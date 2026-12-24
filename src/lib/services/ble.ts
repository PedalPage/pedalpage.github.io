// Web Bluetooth devices: picking, notifications and ERG writes.
import {
  CrankCadence,
  CSC_FEATURE,
  CSC_MEASUREMENT,
  CSC_SERVICE,
  parseCscFeature,
  parseCscMeasurement,
} from '../core/ble/csc';
import {
  CONTROL_POINT,
  FTMS_SERVICE,
  INDOOR_BIKE_DATA,
  MACHINE_FEATURE,
  MACHINE_STATUS,
  parseControlPointResponse,
  parseIndoorBikeData,
  type ControlPointResult,
} from '../core/ble/ftms';
import { HEART_RATE_MEASUREMENT, HRS_SERVICE, parseHeartRate } from '../core/ble/hrs';
import { DeviceLink, UnsupportedDeviceError } from './device-link';
import { eventLog, hex } from './event-log';
import { ErgWriter, type ControlPointCommand } from './erg-writer';
import type { DeviceListener, DeviceRole, DeviceService } from './types';

const CYCLING_POWER_SERVICE = 0x1818;
const ANSWER_TIMEOUT_MS = 5000;

// Name prefixes catch devices that do not advertise their service. Chrome hides every
// service that is not listed, so those need `optionalServices` too.
const PICKER: Record<DeviceRole, RequestDeviceOptions> = {
  trainer: {
    filters: [{ services: [FTMS_SERVICE] }, { namePrefix: 'VANRYSEL' }, { namePrefix: 'D500' }],
    optionalServices: [FTMS_SERVICE, CYCLING_POWER_SERVICE],
  },
  hrm: {
    filters: [{ services: [HRS_SERVICE] }, { namePrefix: 'Polar' }],
    optionalServices: [HRS_SERVICE],
  },
  cadence: {
    filters: [{ services: [CSC_SERVICE] }],
    optionalServices: [CSC_SERVICE],
  },
};

const isNotFound = (e: unknown) => e instanceof DOMException && e.name === 'NotFoundError';

async function pick(role: DeviceRole): Promise<BluetoothDevice | null> {
  try {
    return await navigator.bluetooth.requestDevice(PICKER[role]);
  } catch (e) {
    if (isNotFound(e)) return null; // the rider closed the picker
    throw e;
  }
}

async function serviceOf(gatt: BluetoothRemoteGATTServer, uuid: number, label: string) {
  try {
    return await gatt.getPrimaryService(uuid);
  } catch (e) {
    if (isNotFound(e)) throw new UnsupportedDeviceError(`This device has no ${label} service.`);
    throw e;
  }
}

async function subscribe(
  role: DeviceRole,
  service: BluetoothRemoteGATTService,
  uuid: number,
  onValue: (value: DataView) => void,
): Promise<BluetoothRemoteGATTCharacteristic> {
  const characteristic = await service.getCharacteristic(uuid);
  characteristic.addEventListener('characteristicvaluechanged', () => {
    const { value } = characteristic;
    if (!value) return;
    eventLog.log(role, `0x${uuid.toString(16)} [${hex(value)}]`);
    try {
      onValue(value);
    } catch (e) {
      eventLog.log(role, `bad packet: ${e}`);
      throw e;
    }
  });
  return characteristic.startNotifications();
}

/** Extra trainer details, only for the log; a trainer without them works just as well. */
async function logTrainerDetails(service: BluetoothRemoteGATTService): Promise<void> {
  try {
    const feature = await service.getCharacteristic(MACHINE_FEATURE);
    eventLog.log('trainer', `features [${hex(await feature.readValue())}]`);
    await subscribe('trainer', service, MACHINE_STATUS, () => {});
  } catch (e) {
    eventLog.log('trainer', `details not available: ${e}`);
  }
}

/** Pairs each control point write with the indication that answers it. */
async function controlPoint(service: BluetoothRemoteGATTService): Promise<ControlPointCommand> {
  let onAnswer: ((opCode: number, result: ControlPointResult) => void) | null = null;
  const characteristic = await subscribe('trainer', service, CONTROL_POINT, (value) => {
    const { requestOpCode, result } = parseControlPointResponse(value);
    onAnswer?.(requestOpCode, result);
  });
  return (bytes) =>
    new Promise((resolve, reject) => {
      eventLog.log('trainer', `write [${hex(bytes)}]`);
      const fail = (e: unknown) => {
        eventLog.log('trainer', `write failed: ${e}`);
        reject(e);
      };
      const timer = setTimeout(
        () => fail(new Error('the trainer did not answer')),
        ANSWER_TIMEOUT_MS,
      );
      onAnswer = (opCode, result) => {
        if (opCode !== bytes[0]) return;
        clearTimeout(timer);
        eventLog.log('trainer', `op 0x${opCode.toString(16)}: ${result}`);
        resolve(result);
      };
      characteristic.writeValueWithResponse(bytes as BufferSource).catch((e) => {
        clearTimeout(timer);
        fail(e);
      });
    });
}

export class BleDevices implements DeviceService {
  /** A lost device is called back without a limit during a ride. */
  riding = false;
  readonly #links = new Map<DeviceRole, DeviceLink>();
  #erg: ErgWriter | null = null;
  #targetW: number | null = null;
  #slope: number | null = null;

  constructor(private readonly listener: DeviceListener) {}

  async connect(role: DeviceRole): Promise<void> {
    const device = await pick(role);
    if (!device) return;
    this.disconnect(role);
    const name = device.name ?? 'Unnamed device';
    const link = new DeviceLink(
      device,
      (gatt) => this.#setup(role, gatt),
      (status, error) => {
        if (role === 'trainer' && status !== 'connected') this.#closeErg();
        this.listener.onStatus(role, { status, name, error });
      },
      () => this.riding,
    );
    this.#links.set(role, link);
    link.open();
  }

  disconnect(role: DeviceRole): void {
    this.#links.get(role)?.close();
    this.#links.delete(role);
  }

  setTarget(watts: number | null): void {
    this.#targetW = watts;
    this.#slope = null;
    this.#erg?.setTarget(watts);
  }

  setSlope(percent: number): void {
    this.#targetW = null;
    this.#slope = percent;
    this.#erg?.setSlope(percent);
  }

  #closeErg(): void {
    this.#erg?.close();
    this.#erg = null;
  }

  #setup(role: DeviceRole, gatt: BluetoothRemoteGATTServer): Promise<void> {
    if (role === 'trainer') return this.#setupTrainer(gatt);
    return role === 'hrm' ? this.#setupHrm(gatt) : this.#setupCadence(gatt);
  }

  async #setupTrainer(gatt: BluetoothRemoteGATTServer): Promise<void> {
    this.#closeErg();
    const service = await serviceOf(gatt, FTMS_SERVICE, 'Fitness Machine');
    await subscribe('trainer', service, INDOOR_BIKE_DATA, (value) => {
      const data = parseIndoorBikeData(value);
      this.listener.onReading('trainer', {
        powerW: data.powerW ?? null,
        speedKmh: data.speedKmh ?? null,
        cadenceRpm: data.cadenceRpm ?? null,
      });
    });
    await logTrainerDetails(service);
    const command = await controlPoint(service);
    this.#erg = new ErgWriter(command, () => this.#links.get('trainer')?.drop());
    if (this.#slope === null) this.#erg.setTarget(this.#targetW);
    else this.#erg.setSlope(this.#slope);
  }

  async #setupHrm(gatt: BluetoothRemoteGATTServer): Promise<void> {
    const service = await serviceOf(gatt, HRS_SERVICE, 'Heart Rate');
    await subscribe('hrm', service, HEART_RATE_MEASUREMENT, (value) => {
      const { bpm, contact } = parseHeartRate(value);
      const valid = bpm > 0 && contact !== 'not-detected';
      this.listener.onReading('hrm', { hrBpm: valid ? bpm : null });
    });
  }

  async #setupCadence(gatt: BluetoothRemoteGATTServer): Promise<void> {
    const service = await serviceOf(gatt, CSC_SERVICE, 'Cycling Speed and Cadence');
    const feature = await service.getCharacteristic(CSC_FEATURE);
    if (!parseCscFeature(await feature.readValue()).crank) {
      throw new UnsupportedDeviceError('This sensor measures speed only, not cadence.');
    }
    const cadence = new CrankCadence();
    await subscribe('cadence', service, CSC_MEASUREMENT, (value) => {
      const { crank } = parseCscMeasurement(value);
      if (!crank) return;
      this.listener.onReading('cadence', {
        cadenceRpm: cadence.update(crank, performance.now()),
      });
    });
  }
}
