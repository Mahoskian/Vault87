#!/usr/bin/env python3
"""Rebuild mcu-data.js for the NUCLEO-G474RE board explorer.

Inputs come from ST's public CubeMX pin database (github.com/STMicroelectronics/STM32_open_pin_data):
    mcu/STM32G474R(B-C-E)Tx.xml                 pins and the signals each one carries
    mcu/IP/GPIO-STM32G47x_gpio_v1_0_Modes.xml   alternate-function number and HAL macro per signal
The I/O structure column (FT_a, TT_a, ...) is not in that database; it is typed in below from
datasheet DS12288 Rev 6, Table 12, LQFP64 column.

Usage:
    python3 gen_mcu_data.py <mcu.xml> <gpio_modes.xml> ../mcu-data.js
"""
import sys, re, json
import xml.etree.ElementTree as ET
mcu_path, gpio_path, out_path = sys.argv[1:4]
ns = {'n': 'http://dummy.com'}
mcu = ET.parse(mcu_path).getroot()
gpio = ET.parse(gpio_path).getroot()

afmap = {}
for gp in gpio.findall('n:GPIO_Pin', ns):
    d = afmap.setdefault(gp.get('Name'), {})
    for sig in gp.findall('n:PinSignal', ns):
        for sp in sig.findall('n:SpecificParameter', ns):
            if sp.get('Name') == 'GPIO_AF':
                v = sp.find('n:PossibleValue', ns).text
                m = re.match(r'GPIO_AF(\d+)_', v)
                if m: d[sig.get('Name')] = (int(m.group(1)), v)

# DS12288 Rev 6, Table 12, LQFP64 column
STRUCT = {
 'PC13':'FT','PC14':'FT','PC15':'FT','PF0':'FT_fa','PF1':'FT_a','PG10':'NRST',
 'PC0':'FT_a','PC1':'TT_a','PC2':'FT_a','PC3':'TT_a',
 'PA0':'TT_a','PA1':'TT_a','PA2':'FT_a','PA3':'TT_a','PA4':'TT_a','PA5':'TT_a','PA6':'TT_a','PA7':'TT_a',
 'PC4':'FT_fa','PC5':'TT_a','PB0':'TT_a','PB1':'TT_a','PB2':'TT_a','PB10':'TT_a',
 'PB11':'TT_a','PB12':'TT_a','PB13':'TT_a','PB14':'TT_a','PB15':'TT_a',
 'PC6':'FT_f','PC7':'FT_f','PC8':'FT_f','PC9':'FT_f',
 'PA8':'FT_a','PA9':'FT_fda','PA10':'FT_fda','PA11':'FT_u','PA12':'FT_u',
 'PA13':'FT_f','PA14':'FT_f','PA15':'FT_f',
 'PC10':'FT','PC11':'FT_f','PC12':'FT','PD2':'FT',
 'PB3':'FT','PB4':'FT_c','PB5':'FT_f','PB6':'FT_c','PB7':'FT_f','PB8':'FT_f','PB9':'FT_f',
}
pins = []
for p in mcu.findall('n:Pin', ns):
    full = p.get('Name'); pos = int(p.get('Position')); typ = p.get('Type')
    short = re.match(r'P[A-G]\d+', full).group(0) if re.match(r'P[A-G]\d+', full) else full
    sigs = [s.get('Name') for s in p.findall('n:Signal', ns)]
    afs = afmap.get(full, {})
    af = {}; analog = []; trig = []; sysf = []
    for sn in sigs:
        if sn == 'GPIO': continue
        if sn in afs:
            n, macro = afs[sn]
            af.setdefault(n, []).append([sn, macro])
        elif sn.endswith('_SEC'):
            continue
        elif re.match(r'(ADC|DAC)\d_EXTI\d+', sn):
            trig.append(sn)
        elif re.match(r'(ADC\d_IN|DAC\d_OUT|COMP\d_IN|OPAMP\d_|VREFBUF)', sn):
            analog.append(sn)
        else:
            sysf.append(sn)
    # drop bare OPAMPx_VINM when a numbered VINM0/VINM1 exists on the same pin
    numbered = {re.sub(r'\d$', '', a) for a in analog if re.match(r'OPAMP\d_VINM\d$', a)}
    analog = [a for a in analog if a not in numbered]
    rec = {'pos': pos, 'id': short, 'name': full, 'io': typ == 'I/O'}
    if typ == 'I/O':
        rec['st'] = STRUCT[short]
        af[15] = [['EVENTOUT', 'GPIO_AF15_EVENTOUT']]
        rec['af'] = {str(k): af[k] for k in sorted(af)}
    if analog: rec['an'] = analog
    if trig: rec['tr'] = trig
    if sysf: rec['sy'] = sysf
    pins.append(rec)
assert len(pins) == 64 and sum(1 for p in pins if p['io']) == 52
meta = {
  'ips': sorted({ip.get('InstanceName') for ip in mcu.findall('n:IP', ns)}),
  'refName': mcu.get('RefName'), 'die': mcu.find('n:Die', ns).text,
}
with open(out_path, 'w') as f:
    f.write('/* STM32G474RET6 (LQFP64) pin database for the NUCLEO-G474RE board explorer.\n')
    f.write('   Generated from STMicroelectronics STM32_open_pin_data (%s, GPIO-STM32G47x_gpio_v1_0)\n' % meta['refName'])
    f.write('   and datasheet DS12288 Rev 6, Table 12 (I/O structure column).\n')
    f.write('   Fields: pos = LQFP64 pin, st = I/O structure, af = {AFn: [[signal, HAL macro], ...]},\n')
    f.write('   an = analog functions, tr = EXTI trigger lines, sy = system functions. */\n')
    f.write('window.NUCLEO = window.NUCLEO || {};\n')
    f.write('window.NUCLEO.mcuPeripherals = %s;\n' % json.dumps(meta['ips']))
    f.write('window.NUCLEO.mcuPins = [\n')
    for p in pins:
        f.write('  ' + json.dumps(p, separators=(',', ':')) + ',\n')
    f.write('];\n')
print('wrote', out_path, sum(len(v) for p in pins for v in p.get('af', {}).values()), 'AF entries')
