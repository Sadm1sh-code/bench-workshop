// Example projects shipped with the app (Examples menu). A program source "@file" is filled in from
// the file of that name here (so sketches stay readable as files).
import obstacleIno from './obstacle-rover.ino?raw';
import espSwitchIno from './esp32-web-switch.ino?raw';
import espSwitch from './esp32-web-switch.bench?raw';
import wifiRoverIno from './wifi-rover.ino?raw';
import wifiRover from './wifi-rover.bench?raw';
import obstacle from './obstacle-rover.bench?raw';
import rover from './rover.bench?raw';
import rp2040Modules from './rp2040-modules.bench?raw';
import servoArm from './servo-arm.bench?raw';
import servoArmIno from './servo-arm.ino?raw';
import mpyServo from './micropython-servo.bench?raw';
import mpyServoPy from './micropython-servo.py?raw';
import r4Matrix from './r4-led-matrix.bench?raw';
import r4MatrixIno from './r4-led-matrix.ino?raw';
import bleFace from './ble-face.bench?raw';
import bleFaceIno from './ble-face.ino?raw';
import i2sSpeaker from './i2s-speaker.bench?raw';
import i2sSpeakerIno from './i2s-speaker.ino?raw';
import springClock from './spring-clock.bench?raw';
import springyThings from './springy-things.bench?raw';
import mechanicalClock from './mechanical-clock.bench?raw';
import cupBalancer from './cup-balancer.bench?raw';
import cupBalancerIno from './cup-balancer.ino?raw';
import brassFoundry from './brass-foundry.bench?raw';
import kettle from './kettle.bench?raw';
import liquidLayers from './liquid-layers.bench?raw';
import glassFurnace from './glass-furnace.bench?raw';
import dryIceBox from './dry-ice-box.bench?raw';
import ammoniaSmoke from './ammonia-smoke.bench?raw';
import iodineCrystals from './iodine-crystals.bench?raw';
import liquidNitrogen from './liquid-nitrogen.bench?raw';
import bakingSoda from './baking-soda-vinegar.bench?raw';
import dryIceFoam from './dry-ice-foam.bench?raw';
import cannon from './cannon.bench?raw';
import propCart from './prop-cart.bench?raw';
import propCartIno from './prop-cart.ino?raw';

const FILES: Record<string, string> = {
  'obstacle-rover.ino': obstacleIno, 'esp32-web-switch.ino': espSwitchIno, 'wifi-rover.ino': wifiRoverIno, 'servo-arm.ino': servoArmIno, 'micropython-servo.py': mpyServoPy,
  'r4-led-matrix.ino': r4MatrixIno, 'ble-face.ino': bleFaceIno, 'i2s-speaker.ino': i2sSpeakerIno, 'cup-balancer.ino': cupBalancerIno, 'prop-cart.ino': propCartIno,
};

function withFiles(text: string) {
  const p = JSON.parse(text);
  for (const prog of Object.values<any>(p.programs ?? {}))
    if (typeof prog.source === 'string' && prog.source.startsWith('@')) prog.source = FILES[prog.source.slice(1)] ?? '';
  return JSON.stringify(p);
}

import { t } from '../i18n';

export const EXAMPLES: { name: string; description: string; text: string }[] = [
  { name: t('ex_obstacle'), description: t('ex_obstacle_desc'), text: withFiles(obstacle) },
  { name: t('ex_rover'), description: t('ex_rover_desc'), text: rover },
  { name: t('ex_rp2040'), description: t('ex_rp2040_desc'), text: rp2040Modules },
  { name: t('ex_wifi_rover'), description: t('ex_wifi_rover_desc'), text: withFiles(wifiRover) },
  { name: t('ex_web_switch'), description: t('ex_web_switch_desc'), text: withFiles(espSwitch) },
  { name: t('ex_mpy_servo'), description: t('ex_mpy_servo_desc'), text: withFiles(mpyServo) },
  { name: t('ex_servo_arm'), description: t('ex_servo_arm_desc'), text: withFiles(servoArm) },
  { name: t('ex_r4_matrix'), description: t('ex_r4_matrix_desc'), text: withFiles(r4Matrix) },
  { name: t('ex_ble_face'), description: t('ex_ble_face_desc'), text: withFiles(bleFace) },
  { name: t('ex_i2s'), description: t('ex_i2s_desc'), text: withFiles(i2sSpeaker) },
  { name: t('ex_spring_clock'), description: t('ex_spring_clock_desc'), text: springClock },
  { name: t('ex_springs'), description: t('ex_springs_desc'), text: springyThings },
  { name: t('ex_mech_clock'), description: t('ex_mech_clock_desc'), text: mechanicalClock },
  { name: t('ex_cup'), description: t('ex_cup_desc'), text: withFiles(cupBalancer) },
  { name: t('ex_brass'), description: t('ex_brass_desc'), text: brassFoundry },
  { name: t('ex_kettle'), description: t('ex_kettle_desc'), text: kettle },
  { name: t('ex_layers'), description: t('ex_layers_desc'), text: liquidLayers },
  { name: t('ex_glass'), description: t('ex_glass_desc'), text: glassFurnace },
  { name: t('ex_dryice_box'), description: t('ex_dryice_box_desc'), text: dryIceBox },
  { name: t('ex_ammonia'), description: t('ex_ammonia_desc'), text: ammoniaSmoke },
  { name: t('ex_iodine'), description: t('ex_iodine_desc'), text: iodineCrystals },
  { name: t('ex_nitrogen'), description: t('ex_nitrogen_desc'), text: liquidNitrogen },
  { name: t('ex_soda'), description: t('ex_soda_desc'), text: bakingSoda },
  { name: t('ex_foam'), description: t('ex_foam_desc'), text: dryIceFoam },
  { name: t('ex_cannon'), description: t('ex_cannon_desc'), text: cannon },
  { name: t('ex_cart'), description: t('ex_cart_desc'), text: withFiles(propCart) },
];
