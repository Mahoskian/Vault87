/* NUCLEO-G474RE (MB1367) board data for the board explorer.

   Sources (abbreviations used in `src` fields):
     UM  = UM2505 Rev 7, "STM32G4 Nucleo-64 boards (MB1367)" user manual  (the PDF next to this file)
     DS  = DS12288 Rev 6, STM32G474xB/xC/xE datasheet
     SCH = MB1367-G474RE-C04 schematic (January 2019), 8 sheets
     RM  = RM0440, STM32G4 reference manual
   Coordinates are millimetres from the top-left corner of the board seen from the top side,
   taken from UM Figure 6 (mechanical drawing) and scaled off UM Figures 4 and 5.

   Text markup understood by the viewer:
     [[ID]] or [[ID|label]]  link to a board element (CN7.24, JP5, SB17, U12, PA5, rail:3V3, guide:power)
     **bold**   `code`
*/
window.NUCLEO = window.NUCLEO || {};
(function (N) {
  'use strict';

  N.board = {
    name: 'NUCLEO-G474RE',
    ref: 'MB1367',
    mcu: 'STM32G474RET6',
    w: 70, h: 82.5,
    // outline: main body is 80.5 mm tall, the 33 mm wide centre tab reaches 82.5 mm
    outline: [[1.6, 0], [68.4, 0], [70, 1.6], [70, 78.9], [68.4, 80.5], [48.5, 80.5], [46.5, 82.5], [13.5, 82.5], [11.5, 80.5], [1.6, 80.5], [0, 78.9], [0, 1.6]],
    holes: [[10.87, 27.93], [59.13, 29.2], [43.89, 80.0]],
    photoTop: { href: 'assets/board-top.jpg', x: 0.244, y: -0.097, w: 69.58, h: 83.55 },
    photoBottom: { href: 'assets/board-bottom.jpg', x: 0.123, y: -0.82, w: 69.72, h: 83.79 },
  };

  N.sources = {
    UM: 'UM2505 Rev 7 (May 2026), STM32G4 Nucleo-64 boards (MB1367) user manual',
    DS: 'DS12288 Rev 6, STM32G474xB/xC/xE datasheet',
    SCH: 'MB1367-G474RE-C04 schematic (January 2019)',
    RM: 'RM0440, STM32G4 series reference manual',
    DB: 'STM32_open_pin_data, STM32G474R(B-C-E)Tx (STM32CubeMX pin database)',
  };

  /* ------------------------------------------------------------------ rails and special nets */
  N.rails = {
    GND: {
      cat: 'gnd', name: 'Ground', volts: '0 V',
      body: [
        'Board ground, the reference for every signal and supply on the board.',
        '[[CN11]] and [[CN12]] in the top corners are two-pin posts wired only to ground. They are there so an oscilloscope or logic-analyzer ground clip has somewhere solid to hold.',
        'Analog ground ([[rail:AGND|AGND]]) joins this net through solder bridge [[SB11]].',
      ],
      src: ['SCH sheets 5 and 7', 'UM Table 15, Table 16'],
    },
    AGND: {
      cat: 'gnd', name: 'Analog ground', volts: '0 V',
      body: [
        'Ground return for the analog side: MCU pin 27 (VSSA), the VREF+ decoupling capacitors and the [[U14]] voltage reference.',
        'It is joined to digital ground by [[SB11]]. The manual marks that bridge "Reserved, do not modify".',
        'Use this pin as the ground for sensitive analog measurements so return currents stay out of the digital ground path.',
      ],
      src: ['SCH sheet 4', 'UM Table 12'],
    },
    '3V3': {
      cat: 'pwr', name: '3.3 V rail', volts: '3.3 V',
      facts: [
        ['Regulator', '[[U12]] LD39050PU33R, 500 mA LDO, fed from the 5 V rail'],
        ['Feeds', 'MCU VDD through [[JP6]], IOREF through [[SB39]], user LED LD2, CN4 pin 3'],
        ['As an input', '3.0 V to 3.6 V, 1.3 A max'],
      ],
      body: [
        'Output of the on-board 3.3 V regulator. It is present whenever the board has a 5 V source selected on [[JP5]].',
        'It can also be used as the power **input**: a shield or bench supply may feed 3.3 V straight into CN6 pin 4 or CN7 pin 16. In that mode the ST-LINK is not powered, so programming, debugging and the virtual COM port do not work. UM Figure 14 shows JP5 with no jumper fitted for this case.',
        'The MCU itself runs from [[rail:VDD|VDD]], which is this rail after the IDD jumper [[JP6]].',
      ],
      warn: ['Do not feed 3.3 V in here while another source is also driving the board through JP5.'],
      src: ['UM section 7.4, Table 9, Figure 14', 'SCH sheet 6'],
    },
    '5V': {
      cat: 'pwr', name: '5 V rail', volts: '5 V',
      facts: [
        ['Selected by', '[[JP5]] (5V_SEL)'],
        ['Default source', 'ST-LINK USB through the [[U4]] power switch (5V_USB_STLK)'],
        ['Indicator', '[[LD3]] green, lit whenever this rail is up'],
        ['USB budget', '500 mA limit at the switch; above 300 mA total, use an external supply'],
      ],
      body: [
        'The board 5 V rail, after the source selector [[JP5]]. It feeds the 3.3 V regulator [[U12]] and the VREF circuit, and comes out on CN6 pin 5 and CN7 pin 18 for shields.',
        'This pin is an **output**. To power the board from an external 5 V supply use [[CN7.6|E5V]] instead, with JP5 on [5-6].',
        'On USB power the rail only appears after the PC has enumerated the ST-LINK: the ST-LINK MCU then switches [[U4]] on. If the host cannot grant the current, the switch stays off and LD3 stays dark.',
      ],
      src: ['UM section 7.4, Figures 9 and 10', 'SCH sheet 6'],
    },
    VIN: {
      cat: 'pwr', name: 'VIN, 7 V to 12 V input', volts: '7 V to 12 V',
      facts: [
        ['Regulator', '[[U11]] LD1117S50TR makes 5V_VIN from it'],
        ['Jumper needed', '[[JP5]] on [3-4] (5V_VIN)'],
        ['Max current', '800 mA at 7 V, 450 mA from 7 V to 9 V, 250 mA from 9 V to 12 V'],
      ],
      body: [
        'External supply input in the Arduino VIN position. A linear regulator drops it to 5 V, so the available current falls as the input voltage rises (the regulator has to burn off the difference as heat).',
        'To debug while powered from VIN: set JP5 to [3-4], power VIN first, check that [[LD3]] is on, and only then plug the USB cable in. That way the board is already powered when the PC enumerates the ST-LINK.',
      ],
      warn: ['Keep VIN below 12 V. The schematic carries the note "WARNING voltage applied to VIN <12V".'],
      src: ['UM section 7.4, Table 6, Figure 11, section 7.4.1', 'SCH sheets 5 and 6'],
    },
    E5V: {
      cat: 'pwr', name: 'E5V, external 5 V input', volts: '4.75 V to 5.25 V',
      facts: [
        ['Jumper needed', '[[JP5]] on [5-6] (E5V)'],
        ['Max current', '500 mA'],
      ],
      body: [
        'Regulated 5 V input from an external supply. It bypasses the VIN regulator and goes straight to the JP5 selector.',
        'It also keeps the ST-LINK alive through diode D2 and regulator [[U7]], so the same power-up order applies as for VIN: external supply first, USB second.',
      ],
      src: ['UM section 7.4, Table 7, Figure 12', 'SCH sheets 6 and 7'],
    },
    '5V_USB_CHGR': {
      cat: 'pwr', name: 'USB VBUS, before the power switch', volts: '5 V',
      body: [
        'The raw 5 V from the ST-LINK USB connector [[CN1]], taken before the current-limited switch [[U4]]. The manual notes that it "rises first", before the board 5 V rail.',
        'With [[JP5]] on [7-8] this is what powers the board: the mode for running from a USB charger or power bank, which never enumerates and so never turns U4 on. UM Figure 13 marks this mode "No debug", and there is no 500 mA limit from U4 in that path.',
      ],
      src: ['UM Table 8, Figure 13, Table 16 note 4', 'SCH sheet 7'],
    },
    VDD: {
      cat: 'pwr', name: 'MCU supply VDD', volts: '3.3 V (1.71 V to 3.6 V allowed)',
      facts: [
        ['Comes from', '[[rail:3V3|3V3]] through the IDD jumper [[JP6]]'],
        ['MCU pins', '16, 32, 48, 64 (VDD); 29 (VDDA) through ferrite L1; 1 (VBAT) through [[SB38]]'],
        ['Decoupling', '4.7 µF bulk plus 100 nF at each VDD pin'],
      ],
      body: [
        'The digital supply of the STM32G474. Everything the MCU draws flows through [[JP6]], which is why pulling that jumper and inserting an ammeter measures MCU current alone.',
        'The user LED LD2 is deliberately powered from 3V3 ahead of JP6, so it does not show up in an IDD measurement.',
      ],
      src: ['UM section 7.6.4', 'SCH sheets 4 and 6', 'DS Table 17'],
    },
    VDDA: {
      cat: 'pwr', name: 'Analog supply VDDA', volts: '3.3 V',
      facts: [
        ['MCU pin', '29 (VDDA)'],
        ['Comes from', 'VDD through ferrite bead L1 (600 Ω at 100 MHz); [[SB8]] bypasses the bead'],
        ['Decoupling', '1 µF and 100 nF to analog ground'],
        ['Minimum', '1.62 V for ADC and comparators, 1.71 V for DAC, 2.0 V for op-amps, 2.4 V for VREFBUF'],
      ],
      body: [
        'Supply of the analog blocks: ADCs, DACs, comparators, op-amps and the reference buffer. The schematic calls the net AVDD.',
        'It is not on any header. The header pin labelled AVDD in the manual figure is the [[rail:VREFP|VREF+]] net.',
      ],
      src: ['SCH sheet 4', 'UM Table 12', 'DS Table 17'],
    },
    VBAT: {
      cat: 'pwr', name: 'Backup domain supply', volts: '1.55 V to 3.6 V',
      facts: [
        ['MCU pin', '1 (VBAT)'],
        ['Default', 'tied to VDD by [[SB38]]'],
        ['Decoupling', 'C53, 1 µF'],
      ],
      body: [
        'Powers the RTC, the 32.768 kHz oscillator and the backup registers when VDD is absent.',
        'To run the backup domain from a coin cell or supercapacitor, open [[SB38]] and feed this pin (CN7 pin 33).',
      ],
      src: ['UM Table 12', 'SCH sheet 4', 'DS Table 17'],
    },
    IOREF: {
      cat: 'pwr', name: 'Arduino I/O reference', volts: '3.3 V',
      body: [
        'Tells an Arduino shield which logic level the board uses. It is tied to [[rail:3V3|3V3]] through [[SB39]], so shields that adapt their level shifters to IOREF will run at 3.3 V.',
      ],
      src: ['UM Table 12, Table 15', 'SCH sheet 5'],
    },
    VREFP: {
      cat: 'pwr', name: 'VREF+, analog reference', volts: '3.25 V by default',
      facts: [
        ['MCU pin', '28 (VREF+), through ferrite L2'],
        ['Selector', '[[JP8]]: [1-2] on-board reference (default), [2-3] VDD'],
        ['Reference IC', '[[U14]] TL1431CL5T: 3.25 V, or 2.5 V with [[SB14]] fitted and R34 removed'],
        ['Decoupling', '1 µF and 100 nF from VREF+ to VSSA'],
      ],
      body: [
        'Reference voltage for the ADCs and DACs. It appears on the Arduino AREF position (CN5 pin 8, labelled AVDD in the manual figure) and on CN10 pin 7.',
        'Out of the box the ADC full scale is **3.25 V, not 3.3 V**: a 12-bit reading converts as `V = code * 3.25 / 4095`.',
        'The MCU can also drive this pin itself from its internal reference buffer (VREFBUF: 2.048 V, 2.5 V or 2.9 V). Two sources must not drive the pin at once, so pull JP8 before enabling VREFBUF as an output.',
        'For an IDD measurement that includes the current into VREF+, the manual asks for JP8 on [2-3].',
      ],
      src: ['UM section 7.6.3, 7.6.4, Table 15', 'SCH sheets 4 and 6', 'DS features'],
    },
    NRST: {
      cat: 'sys', name: 'Reset, active low', volts: 'idles at VDD',
      facts: [
        ['MCU pin', '7 (PG10-NRST)'],
        ['Pull-up', 'inside the MCU, 25 / 40 / 55 kΩ (min / typ / max)'],
        ['On board', '[[B2]] to ground, C34 100 nF through [[SB1]], ESD diode U10'],
        ['From ST-LINK', 'T_NRST through [[JP3]] and R18 (47 Ω)'],
      ],
      body: [
        'Pulling this net low resets the STM32G474. The black button [[B2]] does exactly that; a shield or an external probe on [[CN4]] can do it too.',
        'Thresholds follow the normal I/O rules: below 0.3 x VDD is low, above 0.7 x VDD is high.',
        'The pin doubles as PG10. Option bytes can turn it into a plain GPIO, and its alternate function AF0 is MCO (clock output).',
      ],
      src: ['UM section 7.6.2, Table 12', 'SCH sheet 3', 'DS Table 58'],
    },
    NC: {
      cat: 'nc', name: 'Not connected', volts: 'none',
      body: ['No connection on this board.'],
      src: ['UM Table 15, Table 16'],
    },
    '3V3_STLK': {
      cat: 'pwr', name: 'ST-LINK 3.3 V supply', volts: '3.3 V',
      body: [
        'Private 3.3 V supply of the ST-LINK/V3E section, made by [[U7]] (LD3985M33R, 150 mA). It is fed through Schottky diodes D1, D2 and D3 from USB VBUS, E5V and 5V_VIN, so the debugger stays powered from whichever 5 V source is present.',
      ],
      src: ['SCH sheet 7'],
    },
    STLK_SWCLK: {
      cat: 'dbg', name: 'ST-LINK MCU SWCLK', volts: '3.3 V logic',
      body: ['SWD clock of the ST-LINK MCU itself ([[U5]], pin PA14). Used only to program the debugger at the factory.'],
      src: ['SCH sheet 7'],
    },
    STLK_SWDIO: {
      cat: 'dbg', name: 'ST-LINK MCU SWDIO', volts: '3.3 V logic',
      body: ['SWD data of the ST-LINK MCU itself ([[U5]], pin PA13). Used only to program the debugger at the factory.'],
      src: ['SCH sheet 7'],
    },
  };

  /* ------------------------------------------------------------------ per-GPIO board notes
     status: free = nothing on the board loads it; shared = usable but something on the board is attached;
             board = taken by a board function in the default configuration */
  N.gpio = {
    PA0: { status: 'free', notes: ['Optional second home for the USER button: fit [[SB21]] and open [[SB16]] to move B1 here, which lets the button use wake-up pin WKUP1.'] },
    PA1: { status: 'free' },
    PA2: {
      status: 'board', cat: 'dbg', use: 'Virtual COM port TX (LPUART1_TX) to the ST-LINK',
      notes: [
        'Default serial console. LPUART1 on PA2 (TX) and PA3 (RX) runs to the ST-LINK and shows up on the PC as a COM port (`/dev/ttyACM*` on Linux). Use alternate function AF12.',
        'It is **not on any header** in the default configuration. Fitting [[SB18]] routes it to D1 (CN9 pin 2, CN10 pin 35); open [[SB13]] and [[SB17]] first so only one driver is on each net.',
        'The debug connector carries it as T_VCP_TX on [[CN4.14|CN4 pin 14]].',
      ],
    },
    PA3: {
      status: 'board', cat: 'dbg', use: 'Virtual COM port RX (LPUART1_RX) from the ST-LINK',
      notes: [
        'Default serial console input, paired with PA2. Alternate function AF12 selects LPUART1_RX.',
        'It is **not on any header** in the default configuration. Fitting [[SB22]] routes it to D0 (CN9 pin 1, CN10 pin 37); open [[SB19]] and [[SB23]] first.',
        'The debug connector carries it as T_VCP_RX on [[CN4.13|CN4 pin 13]].',
      ],
    },
    PA4: { status: 'free', notes: ['DAC1_OUT1 is here: the one DAC output that lands on an Arduino analog position (A2). The other two external DAC outputs are PA5 (D13) and PA6 (D12).'] },
    PA5: {
      status: 'shared', use: 'D13 / SPI1_SCK, and the user LED LD2',
      notes: [
        'Drives the green user LED [[LD2]]: write 1 to light it. The LED sits behind [[SB6]] and transistor Q1, so the pin only sees a 47 kΩ base resistor and the LED current does not come from the pin.',
        'When PA5 is the SPI1 clock, LD2 flickers with bus traffic. Open [[SB6]] to disconnect the LED entirely.',
      ],
    },
    PA6: { status: 'free' },
    PA7: { status: 'free' },
    PA8: { status: 'free' },
    PA9: { status: 'free', notes: ['UCPD1_DBCC1: a high level here at power-up enables the 5.1 kΩ dead-battery pull-down on PB6 (D10) until firmware sets UCPD1_DBDIS in PWR_CR3.'] },
    PA10: { status: 'free', notes: ['UCPD1_DBCC2: a high level here at power-up enables the 5.1 kΩ dead-battery pull-down on PB4 (D5) until firmware sets UCPD1_DBDIS in PWR_CR3.'] },
    PA11: { status: 'free', notes: ['USB full-speed D- (USB_DM). The board has no user USB connector, so wire one to CN10 pins 14 and 12 to use the MCU USB device.'] },
    PA12: { status: 'free', notes: ['USB full-speed D+ (USB_DP). The board has no user USB connector, so wire one to CN10 pins 12 and 14 to use the MCU USB device.'] },
    PA13: {
      status: 'board', cat: 'dbg', use: 'SWDIO, debug data to the ST-LINK',
      notes: [
        'Serial-wire debug data. Connected to the ST-LINK through [[SB40]] and to [[CN4.4|CN4 pin 4]].',
        'After reset the pin is in debug mode with its internal pull-up on.',
      ],
      warn: ['Shared with the debugger. The manual says not to use PA13 and PA14 as I/O pins; doing so cuts off programming until you reset under the debugger.'],
    },
    PA14: {
      status: 'board', cat: 'dbg', use: 'SWCLK, debug clock from the ST-LINK',
      notes: [
        'Serial-wire debug clock. Connected to the ST-LINK through [[SB41]] and to [[CN4.6|CN4 pin 6]].',
        'After reset the pin is in debug mode with its internal pull-down on.',
      ],
      warn: ['Shared with the debugger. The manual says not to use PA13 and PA14 as I/O pins.'],
    },
    PA15: {
      status: 'shared', use: 'JTDI on the debug connector; free I/O on CN7 pin 17',
      notes: [
        'Wired to [[CN4.10|CN4 pin 10]] (T_JTDI) through [[SB9]] and a 47 Ω resistor, for external JTAG probes. SWD does not use it, so with the on-board ST-LINK it is effectively free.',
        'After reset it is in JTAG mode (JTDI) with its internal pull-up on; reconfigure it to use it as GPIO.',
        'Can become Arduino A5 as I2C1_SCL: fit [[SB37]] and open [[SB36]].',
      ],
    },
    PB0: { status: 'free' },
    PB1: { status: 'free' },
    PB2: { status: 'free' },
    PB3: {
      status: 'shared', use: 'D3, and SWO trace output to the ST-LINK',
      notes: [
        'Carries SWO (serial wire viewer / `printf` over ITM) to the ST-LINK through [[SB15]].',
        'After reset the pin is in debug mode (JTDO/SWO). If D3 must be isolated from the ST-LINK, open [[SB15]].',
      ],
    },
    PB4: {
      status: 'free',
      notes: [
        'After reset it is NJTRST with its internal pull-up on.',
        'It is a USB Type-C CC pin (UCPD1_CC2, structure FT_c): a 5.1 kΩ pull-down can be active after reset when PA10 is high. Set UCPD1_DBDIS in PWR_CR3 to remove it.',
      ],
    },
    PB5: { status: 'free' },
    PB6: {
      status: 'free',
      notes: ['It is a USB Type-C CC pin (UCPD1_CC1, structure FT_c): a 5.1 kΩ pull-down can be active after reset when PA9 is high. Set UCPD1_DBDIS in PWR_CR3 to remove it.'],
    },
    PB7: { status: 'free' },
    PB8: {
      status: 'shared', use: 'D15 / I2C1_SCL, and the BOOT0 pin of the MCU',
      notes: [
        'This is the physical BOOT0 pin of the MCU. The manual expects boot selection to be done by option bytes instead (nSWBOOT0 = 0, nBOOT0 = 1: always boot from main flash), which frees the pin for I/O.',
        'Check the option bytes with STM32CubeProgrammer. While nSWBOOT0 is 1 (the value a blank STM32G4 has), the pin is sampled at reset, and anything holding D15/SCL high, such as an I2C pull-up on a shield, starts the system bootloader instead of your program.',
        'Reaches D15 and CN10 pin 3 through [[SB2]], and CN7 pin 7 (silk "BOOT0") through [[SB4]].',
        'Fitting [[JP7]] connects it to a 10 kΩ pull-down (R31). Leave JP7 off when the pin is used for I2C, or the pull-down fights the bus pull-up.',
        'The datasheet recommends not leaving PB8 in analog mode after startup if it is unconnected, to limit consumption.',
      ],
    },
    PB9: { status: 'free', notes: ['Can become Arduino A4 as I2C1_SDA: fit [[SB34]] and open [[SB35]].'] },
    PB10: { status: 'free' },
    PB11: { status: 'free' },
    PB12: { status: 'free' },
    PB13: { status: 'free' },
    PB14: { status: 'free' },
    PB15: { status: 'free' },
    PC0: { status: 'free', notes: ['Reaches A5 and CN7 pin 38 through [[SB36]].'] },
    PC1: { status: 'free', notes: ['Reaches A4 and CN7 pin 36 through [[SB35]].'] },
    PC2: { status: 'free' },
    PC3: { status: 'free' },
    PC4: {
      status: 'free', use: 'D1 / USART1_TX',
      notes: [
        'Default Arduino serial TX: USART1_TX (AF7) reaches D1 and CN10 pin 35 through [[SB13]].',
        'The same pin is also on CN10 pin 34 through [[SB33]].',
        'To send USART1 to the PC instead, fit [[SB12]] (and open SB13 and SB17).',
      ],
    },
    PC5: {
      status: 'free', use: 'D0 / USART1_RX',
      notes: [
        'Default Arduino serial RX: USART1_RX (AF7) reaches D0 and CN10 pin 37 through [[SB19]].',
        'The same pin is also on CN10 pin 6 through [[SB3]].',
        'To receive from the PC on USART1 instead, fit [[SB20]] (and open SB19 and SB23).',
      ],
    },
    PC6: { status: 'free' },
    PC7: { status: 'free' },
    PC8: { status: 'free' },
    PC9: { status: 'free' },
    PC10: { status: 'free' },
    PC11: { status: 'free' },
    PC12: { status: 'free' },
    PC13: {
      status: 'shared', use: 'USER button B1 (reads 1 when pressed)',
      notes: [
        'Connected to the blue button [[B1]] through [[SB16]]. The button is **active high**: pressed pulls the pin to VDD through 330 Ω, released it is held low by a 100 kΩ pull-down. A 100 nF capacitor debounces it, so no internal pull resistor is needed.',
        'PC13 is also wake-up pin WKUP2 and tamper input RTC_TAMP1, so the button can wake the MCU from standby.',
      ],
      warn: ['PC13, PC14 and PC15 are supplied through the backup-domain power switch: as outputs they are limited to 3 mA, 2 MHz and 30 pF, and must not source current into a load such as an LED.'],
    },
    PC14: {
      status: 'board', cat: 'clk', use: 'LSE crystal X2 (32.768 kHz), OSC32_IN',
      notes: [
        'Connected to the 32.768 kHz crystal [[X2]] through [[SB31]].',
        'CN7 pin 25 is **disconnected** by default. To use PC14 as I/O, fit [[SB32]] and open [[SB31]].',
      ],
      warn: ['Backup-domain pin: as an output it is limited to 3 mA, 2 MHz, 30 pF and must not source current.'],
    },
    PC15: {
      status: 'board', cat: 'clk', use: 'LSE crystal X2 (32.768 kHz), OSC32_OUT',
      notes: [
        'Connected to the 32.768 kHz crystal [[X2]] through [[SB30]].',
        'CN7 pin 27 is **disconnected** by default. To use PC15 as I/O, fit [[SB29]] and open [[SB30]].',
      ],
      warn: ['Backup-domain pin: as an output it is limited to 3 mA, 2 MHz, 30 pF and must not source current.'],
    },
    PD2: { status: 'free' },
    PF0: {
      status: 'board', cat: 'clk', use: 'HSE crystal X3 (24 MHz), OSC_IN',
      notes: [
        'Connected to the 24 MHz crystal [[X3]] through [[SB26]].',
        'CN7 pin 29 is **disconnected** by default. Fit [[SB28]] (and open SB25 and SB26) to use PF0 as I/O or to feed in an external clock.',
        'Fitting [[SB27]] instead feeds it the fixed 8 MHz MCO clock from the ST-LINK.',
      ],
    },
    PF1: {
      status: 'board', cat: 'clk', use: 'HSE crystal X3 (24 MHz), OSC_OUT',
      notes: [
        'Connected to the 24 MHz crystal [[X3]] through [[SB25]].',
        'CN7 pin 31 is **disconnected** by default. Fit [[SB24]] (and open SB25 and SB26) to use PF1 as I/O.',
      ],
    },
    PG10: { status: 'board', cat: 'sys', use: 'NRST, reset' },
  };

  /* ------------------------------------------------------------------ connectors
     pin = [number, net, options]
     options: via  = solder bridge in the default path        open = that bridge is open by default
              alt  = [[net, bridge], ...] other nets reachable by fitting a bridge
              ard  = Arduino name    fn = Arduino silk function    ardFn = default function in UM Table 15
              label = name printed in the manual for this pin   note = extra text */
  N.connectors = {
    CN7: {
      title: 'ST morpho header, left', kind: 'morpho', cols: 2, rows: 19,
      part: '2 x 19 male pin header, 2.54 mm pitch',
      body: [
        'One of the two ST morpho headers. Together with [[CN10]] it brings out every I/O and supply pin of the STM32G474.',
        'The pins are male and stick out on **both sides** of the board, so they can be probed from above with a scope or mated with a board underneath.',
        'Odd pins are the outer column (board edge), even pins the inner column.',
      ],
      pins: [
        [1, 'PC10'], [2, 'PC11'], [3, 'PC12'], [4, 'PD2'], [5, 'VDD'], [6, 'E5V'],
        [7, 'PB8', { via: 'SB4', label: 'PB8-BOOT0', note: 'Silk-screened BOOT0. It is the MCU pin PB8-BOOT0, reached through SB4. The supply pin VDD is right next to it on pin 5.' }],
        [8, 'GND'], [9, 'NC'], [10, 'NC'], [11, 'NC'], [12, 'IOREF'], [13, 'PA13'], [14, 'NRST'], [15, 'PA14'], [16, '3V3'],
        [17, 'PA15', { via: 'SB7' }], [18, '5V'], [19, 'GND'], [20, 'GND'], [21, 'PB7'], [22, 'GND'], [23, 'PC13'], [24, 'VIN'],
        [25, 'PC14', { via: 'SB32', open: true }], [26, 'NC'],
        [27, 'PC15', { via: 'SB29', open: true }], [28, 'PA0'],
        [29, 'PF0', { via: 'SB28', open: true }], [30, 'PA1'],
        [31, 'PF1', { via: 'SB24', open: true }], [32, 'PA4'],
        [33, 'VBAT'], [34, 'PB0'], [35, 'PC2'],
        [36, 'PC1', { via: 'SB35', alt: [['PB9', 'SB34']] }],
        [37, 'PC3'],
        [38, 'PC0', { via: 'SB36', alt: [['PA15', 'SB37']] }],
      ],
      src: ['UM section 8.4, Figure 18, Table 16', 'SCH sheet 5'],
    },
    CN10: {
      title: 'ST morpho header, right', kind: 'morpho', cols: 2, rows: 19,
      part: '2 x 19 male pin header, 2.54 mm pitch',
      body: [
        'The right-hand ST morpho header, the partner of [[CN7]].',
        'The pins are male and accessible on both sides of the board.',
        'Odd pins are the inner column, even pins the outer column (board edge).',
      ],
      pins: [
        [1, 'PC9'], [2, 'PC8'], [3, 'PB8', { via: 'SB2' }], [4, 'PC6'], [5, 'PB9'], [6, 'PC5', { via: 'SB3' }],
        [7, 'VREFP', { label: 'VREFP' }], [8, '5V_USB_CHGR'], [9, 'GND'], [10, 'NC'], [11, 'PA5'], [12, 'PA12'],
        [13, 'PA6'], [14, 'PA11'], [15, 'PA7'], [16, 'PB12'], [17, 'PB6'], [18, 'PB11'], [19, 'PC7'], [20, 'GND'],
        [21, 'PA9'], [22, 'PB2'], [23, 'PA8'], [24, 'PB1'], [25, 'PB10'], [26, 'PB15'], [27, 'PB4'], [28, 'PB14'],
        [29, 'PB5'], [30, 'PB13'], [31, 'PB3'], [32, 'AGND'], [33, 'PA10'],
        [34, 'PC4', { via: 'SB33' }],
        [35, 'PC4', { via: 'SB13', alt: [['PA2', 'SB18']], note: 'Same net as Arduino D1 (ARD_D1_TX).' }],
        [36, 'NC'],
        [37, 'PC5', { via: 'SB19', alt: [['PA3', 'SB22']], note: 'Same net as Arduino D0 (ARD_D0_RX).' }],
        [38, 'NC'],
      ],
      src: ['UM section 8.4, Figure 18, Table 16', 'SCH sheet 5'],
    },
    CN6: {
      title: 'Arduino power header', kind: 'arduino', cols: 1, rows: 8,
      part: '1 x 8 female socket, 2.54 mm pitch',
      body: ['Arduino Uno V3 power connector. Shields take their supplies from here.'],
      pins: [
        [1, 'NC', { note: 'The manual lists this pin as NC, "reserved for test". The schematic shows it tied to 5V_VIN (the output of regulator U11) through R30, 1 kΩ.' }],
        [2, 'IOREF'], [3, 'NRST'], [4, '3V3'], [5, '5V'], [6, 'GND'], [7, 'GND'], [8, 'VIN'],
      ],
      src: ['UM section 8.3, Table 15', 'SCH sheet 5'],
    },
    CN8: {
      title: 'Arduino analog header', kind: 'arduino', cols: 1, rows: 6,
      part: '1 x 6 female socket, 2.54 mm pitch',
      body: [
        'Arduino Uno V3 analog inputs A0 to A5.',
        'A4 and A5 can be switched from ADC inputs to the I2C1 bus (the classic Uno position for SDA and SCL) with solder bridges SB34 to SB37.',
      ],
      pins: [
        [1, 'PA0', { ard: 'A0', ardFn: 'ADC12_IN1' }],
        [2, 'PA1', { ard: 'A1', ardFn: 'ADC12_IN2' }],
        [3, 'PA4', { ard: 'A2', ardFn: 'ADC2_IN17' }],
        [4, 'PB0', { ard: 'A3', ardFn: 'ADC3_IN12 or ADC1_IN15' }],
        [5, 'PC1', { ard: 'A4', ardFn: 'ADC12_IN7 (default) / I2C1_SDA with PB9', via: 'SB35', alt: [['PB9', 'SB34']] }],
        [6, 'PC0', { ard: 'A5', ardFn: 'ADC12_IN6 (default) / I2C1_SCL with PA15', via: 'SB36', alt: [['PA15', 'SB37']] }],
      ],
      src: ['UM section 8.3, Table 15', 'SCH sheet 5'],
    },
    CN5: {
      title: 'Arduino digital header, D8 to D15', kind: 'arduino', cols: 1, rows: 10,
      part: '1 x 10 female socket, 2.54 mm pitch',
      body: ['Arduino Uno V3 upper digital connector: D8 to D13, ground, the analog reference position, and the I2C pair SDA/D14 and SCL/D15.'],
      pins: [
        [1, 'PA9', { ard: 'D8', ardFn: 'I/O' }],
        [2, 'PC7', { ard: 'D9', fn: 'PWM', ardFn: 'TIM3_CH2 or TIM8_CH2' }],
        [3, 'PB6', { ard: 'D10', fn: 'PWM/CS', ardFn: 'TIM4_CH1 / SPIx_CS' }],
        [4, 'PA7', { ard: 'D11', fn: 'PWM/MOSI', ardFn: 'TIM3_CH2 / SPI1_MOSI' }],
        [5, 'PA6', { ard: 'D12', fn: 'MISO', ardFn: 'SPI1_MISO' }],
        [6, 'PA5', { ard: 'D13', fn: 'SCK', ardFn: 'SPI1_SCK' }],
        [7, 'GND'],
        [8, 'VREFP', { label: 'AVDD', note: 'Arduino AREF position. The manual figure labels it AVDD; electrically it is the MCU VREF+ net.' }],
        [9, 'PB9', { ard: 'D14', fn: 'SDA', ardFn: 'I2C1_SDA' }],
        [10, 'PB8', { ard: 'D15', fn: 'SCL', ardFn: 'I2C1_SCL', via: 'SB2' }],
      ],
      src: ['UM section 8.3, Table 15', 'SCH sheet 5'],
    },
    CN9: {
      title: 'Arduino digital header, D0 to D7', kind: 'arduino', cols: 1, rows: 8,
      part: '1 x 8 female socket, 2.54 mm pitch',
      body: [
        'Arduino Uno V3 lower digital connector, D0 to D7.',
        'D0 and D1 carry USART1 (PC5, PC4) by default. They are **not** the USB virtual COM port: that is LPUART1 on PA2 and PA3. See [[guide:serial|Serial ports]].',
      ],
      pins: [
        [1, 'PC5', { ard: 'D0', fn: 'RX', ardFn: 'USART1_RX (default) / LPUART1_RX with PA3', via: 'SB19', alt: [['PA3', 'SB22']] }],
        [2, 'PC4', { ard: 'D1', fn: 'TX', ardFn: 'USART1_TX (default) / LPUART1_TX with PA2', via: 'SB13', alt: [['PA2', 'SB18']] }],
        [3, 'PA10', { ard: 'D2', ardFn: 'I/O' }],
        [4, 'PB3', { ard: 'D3', fn: 'PWM', ardFn: 'TIM2_CH2' }],
        [5, 'PB5', { ard: 'D4', ardFn: 'I/O' }],
        [6, 'PB4', { ard: 'D5', fn: 'PWM', ardFn: 'TIM3_CH1' }],
        [7, 'PB10', { ard: 'D6', fn: 'PWM', ardFn: 'TIM2_CH3' }],
        [8, 'PA8', { ard: 'D7', ardFn: 'I/O' }],
      ],
      src: ['UM section 8.3, Table 15', 'SCH sheet 5'],
    },
    CN4: {
      title: 'Debug connector, MIPI10 / STDC14', kind: 'debug', cols: 2, rows: 7,
      part: '2 x 7 shrouded header, 1.27 mm pitch (STDC14 footprint, MIPI10 compatible)',
      body: [
        'Connection point for an external debug probe (STLINK-V3SET, J-Link and similar). A 10-pin MIPI/Cortex cable uses STDC14 pins 3 to 12; the two extra pairs of the 14-pin STDC14 pinout add the virtual COM port.',
        'Two ways to use it: leave the on-board ST-LINK running (power the board, wait until [[LD1]] is steady red, then plug the probe in), or fit [[JP1]] to hold the ST-LINK in reset so all its pins go high-impedance.',
        'The embedded ST-LINK supports SWD and VCP only; the JTDI line is on the connector for external tools.',
      ],
      pins: [
        [1, 'NC', { label: 'Reserved' }],
        [2, 'NC', { label: 'Reserved' }],
        [3, '3V3', { label: 'VDD', note: 'Target VCC reference for the probe. MIPI10 pin 1.' }],
        [4, 'PA13', { label: 'T_SWDIO', via: 'SB40', note: 'Target SWDIO (JTMS in JTAG). MIPI10 pin 2.' }],
        [5, 'GND', { note: 'MIPI10 pin 3.' }],
        [6, 'PA14', { label: 'T_SWCLK', via: 'SB41', note: 'Target SWCLK (JTCK in JTAG). MIPI10 pin 4.' }],
        [7, 'GND', { label: 'KEY', note: 'Key position, connected to GND. MIPI10 pin 5.' }],
        [8, 'PB3', { label: 'T_SWO', via: 'SB15', note: 'Target SWO (JTDO in JTAG). MIPI10 pin 6.' }],
        [9, 'NC', { note: 'MIPI10 pin 7.' }],
        [10, 'PA15', { label: 'T_JTDI', via: 'SB9', note: 'JTAG data in, through R32 (47 Ω). Not used by SWD. MIPI10 pin 8.' }],
        [11, 'GND', { label: 'GNDDetect', note: 'Plug-detect line, tied to GND through R15 (100 Ω). MIPI10 pin 9.' }],
        [12, 'NRST', { label: 'T_NRST', note: 'Target reset. MIPI10 pin 10.' }],
        [13, 'PA3', { label: 'T_VCP_RX', via: 'SB23', alt: [['PC5', 'SB20']], note: 'Target UART RX for the virtual COM port. STDC14 only.' }],
        [14, 'PA2', { label: 'T_VCP_TX', via: 'SB17', alt: [['PC4', 'SB12']], note: 'Target UART TX for the virtual COM port. STDC14 only.' }],
      ],
      src: ['UM section 7.3.3, Table 5, section 8.2, Table 14', 'SCH sheet 7'],
    },
    CN11: {
      title: 'Ground post, right', kind: 'gnd', cols: 1, rows: 2,
      part: '1 x 2 male header',
      body: ['Both pins are ground. A convenient place for an oscilloscope ground clip.'],
      pins: [[1, 'GND'], [2, 'GND']],
      src: ['SCH sheet 7'],
    },
    CN12: {
      title: 'Ground post, left', kind: 'gnd', cols: 1, rows: 2,
      part: '1 x 2 male header',
      body: ['Both pins are ground. A convenient place for an oscilloscope ground clip.'],
      pins: [[1, 'GND'], [2, 'GND']],
      src: ['SCH sheet 7'],
    },
    CN2: {
      title: 'ST-LINK programming pads (reserved)', kind: 'pads', cols: 4, rows: 1,
      part: '1 x 4 footprint, not fitted',
      body: [
        'Four unpopulated pads, silk-screened "RESERVED" and called the DFU connector in the manual. They reach the SWD port of the ST-LINK MCU ([[U5]]) itself, and exist for programming the debugger in production.',
        'You never need these to use the board. ST-LINK firmware updates go over USB.',
        'Pin order is as drawn on schematic sheet 7.',
      ],
      pins: [[1, '3V3_STLK'], [2, 'STLK_SWCLK'], [3, 'GND'], [4, 'STLK_SWDIO']],
      src: ['UM Figure 4', 'SCH sheet 7'],
    },
  };

  /* Pin positions in mm (top view). */
  N.geo = {
    CN7: function (n) { return { x: n % 2 ? 3.25 : 5.79, y: 31.74 + 2.54 * Math.floor((n - 1) / 2) }; },
    CN10: function (n) { return { x: n % 2 ? 64.21 : 66.75, y: 31.74 + 2.54 * Math.floor((n - 1) / 2) }; },
    CN6: function (n) { return { x: 10.87, y: 41.90 + 2.54 * (n - 1) }; },
    CN8: function (n) { return { x: 10.87, y: 64.76 + 2.54 * (n - 1) }; },
    CN5: function (n) { return { x: 59.13, y: 55.62 - 2.54 * (n - 1) }; },
    CN9: function (n) { return { x: 59.13, y: 77.46 - 2.54 * (n - 1) }; },
    CN4: function (n) { return { x: n % 2 ? 9.765 : 11.035, y: 12.82 + 1.27 * Math.floor((n - 1) / 2) }; },
    CN11: function (n) { return { x: 66.75, y: n === 1 ? 6.34 : 3.8 }; },
    CN12: function (n) { return { x: 3.25, y: n === 1 ? 6.34 : 3.8 }; },
    CN2: function (n) { return { x: 11.13 + 2.54 * (n - 1), y: 2.5 }; },
  };

  /* ------------------------------------------------------------------ jumpers */
  N.jumpers = {
    JP1: {
      title: 'ST-LINK reset', silk: 'STLK RST', def: 'OFF',
      pins: [[27.3, 2.5], [24.76, 2.5]], shunt: null,
      positions: [
        ['OFF', true, 'Normal operation. The on-board ST-LINK/V3E runs.'],
        ['ON', false, 'Holds the ST-LINK MCU in reset. All of its I/Os go high-impedance, which hands the SWD lines to an external probe on CN4.'],
      ],
      body: [
        'Fit this jumper when the on-board debugger must get completely out of the way, for example to use a J-Link on [[CN4]].',
        'With it fitted you lose the virtual COM port and USB-controlled power switching as well, since both are run by the ST-LINK MCU.',
      ],
      rel: ['U5', 'CN4'],
      src: ['UM Table 4, section 7.3.3', 'SCH sheet 7'],
    },
    JP3: {
      title: 'Target reset link', silk: 'RST', def: 'ON',
      pins: [[10.87, 31.9], [10.87, 34.44]], shunt: [0, 1],
      positions: [
        ['ON', true, 'The ST-LINK can reset the target: its T_NRST output reaches the MCU NRST pin through R18 (47 Ω).'],
        ['OFF', false, 'The ST-LINK reset output is cut off from the target. Reset then comes only from B2, the headers or CN4.'],
      ],
      body: [
        'Sits in series with the reset line from the debugger to the STM32G474.',
        'Remove it if something else must own NRST, or to stop the ST-LINK from resetting the target when a debug session starts.',
      ],
      rel: ['B2', 'U5', 'CN6.3', 'CN7.14'],
      src: ['UM Table 4', 'SCH sheet 7'],
    },
    JP5: {
      title: '5 V power source selection', silk: '5V_SEL', def: '[1-2]',
      pins: [[59.07, 21.72], [56.53, 21.72], [59.07, 19.18], [56.53, 19.18], [59.07, 16.64], [56.53, 16.64], [59.07, 14.1], [56.53, 14.1]],
      shunt: [0, 1],
      rowLabels: ['5V_STLK', '5V_VIN', 'E5V', '5V_CHGR'],
      positions: [
        ['[1-2]', true, '5V_USB_STLK. Power from the ST-LINK USB port through the 500 mA switch U4. The PC must enumerate the board first.'],
        ['[3-4]', false, '5V_VIN. Power from VIN (7 V to 12 V) through regulator U11.'],
        ['[5-6]', false, 'E5V. Power from an external 5 V supply on CN7 pin 6.'],
        ['[7-8]', false, '5V_USB_CHGR. Power straight from USB VBUS, for chargers and power banks. No enumeration, no current limit, no debug.'],
      ],
      body: [
        'Chooses which 5 V source feeds the board. Exactly one position should carry a jumper. Pin 1 is at the bottom right of the block; the rows from bottom to top are 5V_STLK, 5V_VIN, E5V and 5V_CHGR.',
        'A fifth option needs no jumper at all: feeding 3.3 V directly into the 3V3 pin.',
        'The manual text in two places says "JP2" where it means this jumper (the VIN and USB-charger paragraphs); the tables and the board silk say JP5.',
      ],
      rel: ['U4', 'U11', 'LD3', 'CN7.6', 'CN7.24', 'CN6.8', 'CN1'],
      src: ['UM Table 4, section 7.4', 'SCH sheet 6'],
    },
    JP6: {
      title: 'IDD, MCU current measurement', silk: 'IDD', def: 'ON',
      pins: [[35.64, 41.3], [33.1, 41.3]], shunt: [0, 1],
      positions: [
        ['ON', true, 'The STM32G474 is powered: 3V3 passes to VDD.'],
        ['OFF', false, 'VDD is cut. Connect an ammeter across the two pins to measure the MCU supply current; without a meter the MCU is not powered.'],
      ],
      body: [
        'The only path from the 3.3 V rail to the MCU supply pins, so a meter here reads what the microcontroller alone consumes.',
        'For a complete reading move [[JP8]] to [2-3] as well. Otherwise the current into VREF+ comes from the separate reference circuit and is not counted.',
        'The user LED is powered ahead of this jumper and does not affect the reading.',
      ],
      rel: ['U12', 'U13', 'JP8'],
      src: ['UM section 7.6.4', 'SCH sheet 6'],
    },
    JP7: {
      title: 'BOOT0 pull-down', silk: 'BOOT0', def: 'OFF',
      pins: [[18.2, 60.74], [18.2, 58.2]], shunt: null,
      positions: [
        ['OFF', true, 'PB8-BOOT0 has no external pull resistor. Boot mode is chosen by option bytes, and PB8 is free for I/O (D15 / I2C1_SCL).'],
        ['ON', false, 'Connects PB8-BOOT0 to ground through R31 (10 kΩ), giving the pin a defined low level at reset.'],
      ],
      body: [
        'The STM32G474 can take its BOOT0 value either from pin PB8 or from an option bit. The manual expects the option bit to be used (nSWBOOT0 = 0 with nBOOT0 = 1), so the MCU always boots from main flash and this jumper is left off.',
        'If the option bytes select the pin instead (nSWBOOT0 = 1), fit JP7 for a normal boot from flash, and tie PB8 high to enter the system bootloader. CN7 pin 7 (PB8) sits next to CN7 pin 5 (VDD) for that purpose.',
        'See [[guide:boot|Boot modes]].',
      ],
      rel: ['CN7.7', 'CN5.10', 'CN10.3'],
      src: ['UM Table 4, Table 16 note 2', 'SCH sheet 3', 'DS section 3.7'],
    },
    JP8: {
      title: 'VREF+ source selection', silk: 'VREF', def: '[1-2]',
      pins: [[44.94, 41.3], [42.4, 41.3], [39.86, 41.3]], shunt: [0, 1],
      positions: [
        ['[1-2]', true, 'VREF+ is fed by the on-board precision reference: 3.25 V (or 2.5 V with SB14 fitted and R34 removed).'],
        ['[2-3]', false, 'VREF+ is fed by VDD (3.3 V).'],
      ],
      body: [
        'Selects what the MCU uses as its ADC and DAC reference. Pin 1 is on the right, nearest CN5.',
        'With the default setting an ADC reading of full scale means 3.25 V, not 3.3 V.',
        'Use [2-3] when measuring MCU current on [[JP6]], or when you want the ADC ratiometric to the supply.',
      ],
      rel: ['U14', 'CN5.8', 'CN10.7', 'SB14', 'SB10'],
      src: ['UM Table 4, section 7.6.3', 'SCH sheet 4'],
    },
  };

  /* ------------------------------------------------------------------ solder bridges (all on the bottom side)
     [id, x, y, orientation, default, control, description when ON, description when OFF, related ids]
     x, y are top-view millimetres, scaled from the bottom-side photo (UM Figure 5). */
  N.solderBridges = [
    ['SB1', 47.9, 28.8, 'v', 'ON', '100 nF on NRST', '100 nF capacitor C34 connected from PG10-NRST to ground.', 'Capacitor disconnected from PG10-NRST.', ['B2', 'CN6.3']],
    ['SB2', 53.5, 32.7, 'h', 'ON', 'PB8 to Arduino D15', 'PB8 connected to CN5 pin 10 (SCL/D15) and CN10 pin 3.', 'PB8 not connected to those pins.', ['CN5.10', 'CN10.3'], 'The manual table calls the signal "ARD_D14 / D14"; the pin it lands on is CN5 pin 10, which the manual pinout table and the schematic both name SCL/D15.'],
    ['SB3', 52.2, 37.2, 'v', 'ON', 'PC5 to ST morpho', 'PC5 connected to CN10 pin 6.', 'PC5 not connected to CN10 pin 6.', ['CN10.6']],
    ['SB4', 15.4, 38.7, 'v', 'ON', 'PB8 to ST morpho', 'PB8 connected to CN7 pin 7 (BOOT0).', 'PB8 not connected to CN7 pin 7.', ['CN7.7']],
    ['SB5', 38.0, 40.8, 'v', 'ON', '3.3 V LDO output', 'Regulator U12 supplies the 3V3 rail.', 'U12 is isolated; you must feed 3.3 V in from outside.', ['U12', 'CN6.4']],
    ['SB6', 53.4, 42.9, 'h', 'ON', 'User LED LD2', 'LD2 is driven by PA5 (D13).', 'LD2 is not driven; PA5 is free of the LED circuit.', ['LD2', 'CN5.6']],
    ['SB7', 22.3, 54.8, 'v', 'ON', 'PA15 to ST morpho', 'PA15 connected to CN7 pin 17.', 'PA15 not connected to CN7 pin 17.', ['CN7.17']],
    ['SB8', 43.6, 54.0, 'h', 'OFF', 'Ferrite bead L1', 'L1 is shorted: VDDA connected directly to VDD.', 'L1 filters the VDDA supply.', ['U13.29']],
    ['SB9', 23.9, 54.8, 'v', 'ON', 'JTDI to debug connector', 'PA15 (JTDI) connected to CN4 pin 10.', 'JTDI not connected to CN4 pin 10.', ['CN4.10']],
    ['SB10', 43.6, 55.5, 'h', 'OFF', 'Ferrite bead L2', 'L2 is shorted: VREF+ connected directly to the JP8 selection.', 'L2 filters VREF+.', ['U13.28', 'JP8']],
    ['SB11', 38.5, 56.2, 'v', 'ON', 'AGND to GND', 'Analog ground joined to ground. Reserved, do not modify.', 'AGND not connected to GND.', ['CN10.32']],
    ['SB12', 35.3, 58.1, 'v', 'OFF', 'PC4 USART1_TX to ST-LINK', 'ST-LINK VCP (T_VCP_TX) connected to USART1_TX on PC4.', 'ST-LINK VCP not connected to PC4.', ['CN4.14']],
    ['SB13', 33.9, 58.1, 'v', 'ON', 'PC4 USART1_TX to D1', 'Arduino D1 (ARD_D1_TX) connected to USART1_TX on PC4.', 'D1 not connected to PC4.', ['CN9.2', 'CN10.35']],
    ['SB14', 48.6, 58.4, 'v', 'OFF', 'VREF voltage', 'R33 (10 kΩ) is shorted: VREF = 2.5 V. R34 (33 kΩ) must then be removed.', 'VREF = 3.25 V. R34 (33 kΩ) must be fitted.', ['U14', 'JP8']],
    ['SB15', 26.3, 58.3, 'h', 'ON', 'SWO on PB3', 'ST-LINK T_SWO connected to PB3.', 'T_SWO not connected to PB3; the ST-LINK is isolated from Arduino D3.', ['CN9.4', 'CN4.8']],
    ['SB16', 23.4, 60.7, 'v', 'ON', 'USER button to PC13', 'Button B1 connected to PC13.', 'Button not connected to PC13.', ['B1', 'CN7.23']],
    ['SB17', 35.3, 61.1, 'v', 'ON', 'PA2 LPUART1_TX to ST-LINK', 'ST-LINK VCP (T_VCP_TX) connected to LPUART1_TX on PA2.', 'ST-LINK VCP not connected to PA2.', ['CN4.14']],
    ['SB18', 33.9, 61.1, 'v', 'OFF', 'PA2 LPUART1_TX to D1', 'Arduino D1 connected to LPUART1_TX on PA2.', 'D1 not connected to PA2.', ['CN9.2', 'CN10.35']],
    ['SB19', 39.2, 62.2, 'v', 'ON', 'PC5 USART1_RX to D0', 'Arduino D0 (ARD_D0_RX) connected to USART1_RX on PC5.', 'D0 not connected to PC5.', ['CN9.1', 'CN10.37']],
    ['SB20', 37.9, 62.2, 'v', 'OFF', 'PC5 USART1_RX to ST-LINK', 'ST-LINK VCP (T_VCP_RX) connected to USART1_RX on PC5.', 'ST-LINK VCP not connected to PC5.', ['CN4.13']],
    ['SB21', 20.4, 64.9, 'v', 'OFF', 'USER button to PA0', 'Button B1 connected to PA0 (wake-up pin WKUP1).', 'Button not connected to PA0.', ['B1', 'CN8.1']],
    ['SB22', 39.15, 64.9, 'v', 'OFF', 'PA3 LPUART1_RX to D0', 'Arduino D0 connected to LPUART1_RX on PA3.', 'D0 not connected to PA3.', ['CN9.1', 'CN10.37']],
    ['SB23', 37.8, 64.9, 'v', 'ON', 'PA3 LPUART1_RX to ST-LINK', 'ST-LINK VCP (T_VCP_RX) connected to LPUART1_RX on PA3.', 'ST-LINK VCP not connected to PA3.', ['CN4.13']],
    ['SB24', 36.5, 64.9, 'v', 'OFF', 'PF1 to ST morpho', 'PF1 connected to CN7 pin 31 for use as I/O.', 'PF1 not connected to the header.', ['CN7.31', 'X3'], 'The manual table writes "PF1-OSC_IN" here; PF1 is OSC_OUT.'],
    ['SB25', 35.1, 64.9, 'v', 'ON', 'HSE crystal X3 (OSC_OUT)', 'Crystal X3 connected to PF1-OSC_OUT. Works as a pair with SB26.', 'Crystal disconnected from PF1.', ['X3']],
    ['SB26', 33.8, 64.9, 'v', 'ON', 'HSE crystal X3 (OSC_IN)', 'Crystal X3 connected to PF0-OSC_IN. Works as a pair with SB25.', 'Crystal disconnected from PF0.', ['X3']],
    ['SB27', 32.5, 64.9, 'v', 'OFF', 'ST-LINK MCO as HSE', 'The 8 MHz MCO output of the ST-LINK feeds PF0-OSC_IN.', 'MCO not used as the HSE clock.', ['X3', 'U5']],
    ['SB28', 31.1, 64.9, 'v', 'OFF', 'PF0 to ST morpho', 'PF0 connected to CN7 pin 29 for use as I/O or external clock input.', 'PF0 not connected to the header.', ['CN7.29', 'X3'], 'The manual table writes "PF0-OSC_OUT" here; PF0 is OSC_IN.'],
    ['SB29', 29.8, 64.9, 'v', 'OFF', 'PC15 to ST morpho', 'PC15 connected to CN7 pin 27 for use as I/O.', 'PC15 not connected to the header.', ['CN7.27', 'X2']],
    ['SB30', 28.4, 64.9, 'v', 'ON', 'LSE crystal X2 (OSC32_OUT)', 'Crystal X2 connected to PC15-OSC32_OUT. Works as a pair with SB31.', 'Crystal disconnected from PC15.', ['X2']],
    ['SB31', 27.1, 64.9, 'v', 'ON', 'LSE crystal X2 (OSC32_IN)', 'Crystal X2 connected to PC14-OSC32_IN. Works as a pair with SB30.', 'Crystal disconnected from PC14.', ['X2']],
    ['SB32', 25.8, 64.9, 'v', 'OFF', 'PC14 to ST morpho', 'PC14 connected to CN7 pin 25 for use as I/O or external 32 kHz input.', 'PC14 not connected to the header.', ['CN7.25', 'X2']],
    ['SB33', 53.8, 67.3, 'v', 'ON', 'PC4 to ST morpho', 'PC4 connected to CN10 pin 34.', 'PC4 not connected to CN10 pin 34.', ['CN10.34']],
    ['SB34', 15.6, 77.1, 'v', 'OFF', 'PB9 to Arduino A4', 'PB9 (I2C1_SDA) connected to A4 and CN7 pin 36.', 'PB9 not connected to A4.', ['CN8.5', 'CN7.36']],
    ['SB35', 21.3, 74.5, 'v', 'ON', 'PC1 to Arduino A4', 'PC1 (ADC12_IN7) connected to A4 and CN7 pin 36.', 'PC1 not connected to A4.', ['CN8.5', 'CN7.36']],
    ['SB36', 15.6, 80.4, 'v', 'ON', 'PC0 to Arduino A5', 'PC0 (ADC12_IN6) connected to A5 and CN7 pin 38.', 'PC0 not connected to A5.', ['CN8.6', 'CN7.38']],
    ['SB37', 21.3, 78.2, 'v', 'OFF', 'PA15 to Arduino A5', 'PA15 (I2C1_SCL) connected to A5 and CN7 pin 38.', 'PA15 not connected to A5.', ['CN8.6', 'CN7.38']],
    ['SB38', 22.7, 64.9, 'v', 'ON', 'VBAT from VDD', 'VBAT (MCU pin 1) powered from VDD.', 'VBAT supplied separately through CN7 pin 33.', ['CN7.33']],
    ['SB39', 15.4, 44.7, 'v', 'ON', 'IOREF to 3V3', 'IOREF connected to the 3V3 rail.', 'IOREF not connected to 3V3.', ['CN6.2', 'CN7.12']],
    ['SB40', 17.7, 45.8, 'v', 'ON', 'SWDIO on PA13', 'ST-LINK T_SWDIO connected to PA13.', 'T_SWDIO not connected to PA13.', ['CN7.13', 'CN4.4']],
    ['SB41', 23.2, 45.8, 'v', 'ON', 'SWCLK on PA14', 'ST-LINK T_SWCLK connected to PA14.', 'T_SWCLK not connected to PA14.', ['CN7.15', 'CN4.6']],
  ];
  /* which MCU pins each bridge touches (for cross-links on signal pages) */
  N.sbSignals = {
    SB2: ['PB8'], SB3: ['PC5'], SB4: ['PB8'], SB6: ['PA5'], SB7: ['PA15'], SB9: ['PA15'], SB12: ['PC4'], SB13: ['PC4'],
    SB15: ['PB3'], SB16: ['PC13'], SB17: ['PA2'], SB18: ['PA2'], SB19: ['PC5'], SB20: ['PC5'], SB21: ['PA0'], SB22: ['PA3'],
    SB23: ['PA3'], SB24: ['PF1'], SB25: ['PF1'], SB26: ['PF0'], SB27: ['PF0'], SB28: ['PF0'], SB29: ['PC15'], SB30: ['PC15'],
    SB31: ['PC14'], SB32: ['PC14'], SB33: ['PC4'], SB34: ['PB9'], SB35: ['PC1'], SB36: ['PC0'], SB37: ['PA15'], SB40: ['PA13'],
    SB41: ['PA14'], SB1: ['PG10'],
  };

  /* ------------------------------------------------------------------ parts drawn on the top side
     shape: ic | bga | qfp | sot223 | sot23 | dfn | xtal | led | button | usb | chip (small 2-terminal) */
  N.parts = [
    {
      id: 'U13', shape: 'qfp', x: 32.45, y: 58.5, w: 10, h: 10,
      title: 'STM32G474RET6', sub: 'Target microcontroller, LQFP64',
      facts: [
        ['Core', 'Arm Cortex-M4 with FPU and DSP instructions, MPU, up to 170 MHz (213 DMIPS)'],
        ['Flash', '512 KB with ECC, two banks, 1 KB OTP'],
        ['RAM', '128 KB: 96 KB SRAM (parity on the first 32 KB) plus 32 KB CCM SRAM'],
        ['Supply', 'VDD and VDDA 1.71 V to 3.6 V'],
        ['Package', 'LQFP64, 10 x 10 mm, 0.5 mm pitch, 52 I/Os'],
        ['Temperature', 'suffix 6: -40 to +85 °C ambient'],
        ['Math', 'CORDIC trigonometric accelerator, FMAC filter accelerator'],
        ['Analog', '5 x 12-bit ADC (4 Msps), 7 DAC channels, 7 comparators, 6 op-amps, VREFBUF'],
        ['Timers', '17 in the family, including HRTIM with 184 ps resolution and 12 PWM outputs'],
        ['Interfaces', '3 x FDCAN, 4 x I2C (Fm+), 5 x USART/UART, LPUART, SPI/I2S, SAI, USB FS device, UCPD, Quad-SPI'],
        ['Debug', 'SWD and JTAG, Embedded Trace Macrocell'],
        ['Unique ID', '96-bit'],
      ],
      body: [
        'The microcontroller this board exists to show off. Pin 1 is at the bottom-left corner as the board is drawn here; the pins then count anticlockwise, so pins 1 to 16 run along the bottom edge.',
        'Click any of its 64 leads for that pin, or use the pinout diagram below.',
        'The board is "fully compatible" with the STM32G473RET6 as well, according to the manual.',
        'Clocks: [[X3]] 24 MHz for HSE and [[X2]] 32.768 kHz for LSE. Supply: [[rail:VDD|VDD]] through [[JP6]].',
      ],
      mcuDiagram: true,
      src: ['UM section 1, section 9', 'DS features, Table 12', 'SCH sheets 3 and 4'],
    },
    {
      id: 'U5', shape: 'bga', x: 29.65, y: 14.1, w: 10, h: 10,
      title: 'STM32F723IEK6', sub: 'ST-LINK/V3E debugger MCU',
      facts: [
        ['Role', 'On-board ST-LINK/V3E: SWD debug, virtual COM port, USB mass storage'],
        ['USB', 'High-speed USB 2.0 through CN1'],
        ['USB IDs', '0483:374E without bridge functions, 0483:374F with bridge functions'],
        ['Clock', '[[X1]], 25 MHz'],
        ['Supply', '3V3_STLK from [[U7]]'],
        ['Target signals', 'T_SWDIO, T_SWCLK, T_SWO, T_NRST, T_VCP_TX, T_VCP_RX, MCO, T_JTDI'],
      ],
      body: [
        'A second, larger microcontroller whose only job is to be the debugger. It enumerates on the PC as a composite device: debug port, virtual COM port and a mass-storage drive that accepts drag-and-drop firmware files.',
        'It supports SWD and the virtual COM port for STM32 targets; JTAG is not driven by the embedded probe.',
        'It also manages power: once USB enumeration succeeds it asserts T_PWR_EN, which turns on the switch [[U4]] and powers the rest of the board. It measures the target voltage and drives the status LED [[LD1]].',
        'Every line to the target passes through a 47 Ω series resistor. Its MCO pin can supply a fixed 8 MHz clock to the target through [[SB27]].',
        'Keep its firmware current with STM32CubeProgrammer or the STSW-LINK007 updater. Fit [[JP1]] to hold it in reset.',
      ],
      rel: ['CN1', 'LD1', 'U4', 'CN4', 'JP1', 'JP3', 'X1'],
      src: ['UM section 7.3', 'SCH sheet 7'],
    },
    {
      id: 'CN1', shape: 'usb', x: 34.95, y: 1.8, w: 7.6, h: 5.6,
      title: 'USB Micro-B connector', sub: 'ST-LINK USB, power and debug',
      facts: [
        ['Pin 1, VBUS', '5V_USB_CHGR, 5 V power'],
        ['Pin 2, DM', 'USB_DEV_HS_CN_N, to ST-LINK MCU ball R14'],
        ['Pin 3, DP', 'USB_DEV_HS_CN_P, to ST-LINK MCU ball R15'],
        ['Pin 4, ID', 'not connected'],
        ['Pin 5, GND', 'ground'],
        ['Part', 'Micro-B receptacle (Molex 105017-0001 on the schematic)'],
      ],
      body: [
        'The one cable you need: it powers the board, programs and debugs the STM32G474, and carries the virtual COM port.',
        'It belongs to the ST-LINK, not to the target MCU. The USB device interface of the STM32G474 itself (PA11, PA12) is only on the morpho header.',
        'The data pair runs through the common-mode filter and ESD protector [[U2]]; VBUS is clamped by U3.',
        'A PC port must grant the board its current during enumeration before the 5 V rail turns on. On a host that cannot, or with a charge-only cable, [[LD3]] stays dark: power the board another way (see [[guide:power|Power supply]]).',
      ],
      rel: ['U5', 'U4', 'U2', 'JP5', 'CN10.8'],
      src: ['UM section 8.1, Table 13', 'SCH sheet 7'],
    },
    {
      id: 'B1', shape: 'button', x: 26.8, y: 29.6, w: 6, h: 6, color: 'blue',
      title: 'USER button', sub: 'Blue push-button on PC13',
      facts: [
        ['MCU pin', 'PC13 through [[SB16]] (default), or PA0 through [[SB21]]'],
        ['Polarity', 'active high: pressed reads 1, released reads 0'],
        ['Circuit', 'VDD, button, R27 330 Ω in series, R26 100 kΩ pull-down, C35 100 nF, ESD diode U9'],
        ['Extras on PC13', 'wake-up pin WKUP2, tamper input RTC_TAMP1'],
      ],
      body: [
        'General-purpose button for your application. Configure PC13 as a plain input with no internal pull; the board already provides the pull-down and a debounce capacitor.',
        'Unlike many older Nucleo boards, where the user button pulls the pin low, this one reads **high when pressed**. For an interrupt, trigger on the rising edge (EXTI line 13, `EXTI15_10_IRQn`).',
        'Moving the button to PA0 (fit SB21, open SB16) puts it on wake-up pin WKUP1 instead.',
      ],
      code: '// HAL: read the USER button (pressed == GPIO_PIN_SET)\n__HAL_RCC_GPIOC_CLK_ENABLE();\nGPIO_InitTypeDef io = {0};\nio.Pin  = GPIO_PIN_13;\nio.Mode = GPIO_MODE_INPUT;\nio.Pull = GPIO_NOPULL;      // external 100 k pull-down on the board\nHAL_GPIO_Init(GPIOC, &io);\nif (HAL_GPIO_ReadPin(GPIOC, GPIO_PIN_13) == GPIO_PIN_SET) { /* pressed */ }',
      rel: ['CN7.23', 'SB16', 'SB21'],
      src: ['UM section 7.6.2', 'SCH sheet 3'],
    },
    {
      id: 'B2', shape: 'button', x: 43.2, y: 29.6, w: 6, h: 6, color: 'black',
      title: 'RESET button', sub: 'Black push-button on NRST',
      facts: [
        ['Net', '[[rail:NRST|NRST]], MCU pin 7 (PG10-NRST)'],
        ['Action', 'pressed pulls NRST to ground'],
        ['Circuit', 'C34 100 nF to ground through [[SB1]], ESD diode U10'],
      ],
      body: [
        'Resets the STM32G474. It does not reset the ST-LINK, so the USB connection and COM port stay up.',
        'The same net is on CN6 pin 3 and CN7 pin 14, so a shield can reset the MCU too.',
      ],
      rel: ['CN6.3', 'CN7.14', 'CN4.12', 'JP3', 'SB1'],
      src: ['UM section 7.6.2', 'SCH sheet 3'],
    },
    {
      id: 'LD1', shape: 'led', x: 58.5, y: 5.2, w: 2.6, h: 3.4, color: 'bi',
      title: 'LD1, COM', sub: 'ST-LINK status LED, red and green',
      facts: [
        ['Blinking red', 'first USB enumeration with the PC in progress'],
        ['Red', 'ST-LINK initialised and idle (the default colour)'],
        ['Blinking red and green', 'communicating with the target'],
        ['Green', 'last communication finished successfully'],
        ['Orange', 'communication failure'],
      ],
      body: [
        'Two-colour LED driven by the ST-LINK MCU (signal LED_STLK, 330 Ω per colour). It tells you what the debugger is doing, not what your program is doing.',
        'If it never turns steady red after plugging in, the PC has not enumerated the board: check the cable (many Micro-B cables are charge-only) and the driver.',
      ],
      rel: ['U5'],
      src: ['UM section 7.6.1', 'SCH sheet 7'],
    },
    {
      id: 'LD2', shape: 'led', x: 36.2, y: 30.9, w: 0.9, h: 1.7, color: 'green',
      title: 'LD2, USER', sub: 'Green user LED on PA5 (D13)',
      facts: [
        ['MCU pin', 'PA5, through [[SB6]]'],
        ['Polarity', 'active high: write 1 to light it'],
        ['Driver', 'transistor Q1 (9013 NPN), base through R29 47 kΩ, LED from 3V3 through R25 510 Ω'],
        ['Shares', 'Arduino D13 and SPI1_SCK'],
      ],
      body: [
        'The LED for your application. Because a transistor does the driving, PA5 supplies almost no current and the LED does not count against the pin.',
        'It is powered from 3V3 ahead of the IDD jumper, so it does not disturb an MCU current measurement.',
        'PA5 is also TIM2_CH1 (AF1), so the LED can be dimmed with PWM.',
      ],
      code: '// HAL: blink LD2 on PA5\n__HAL_RCC_GPIOA_CLK_ENABLE();\nGPIO_InitTypeDef io = {0};\nio.Pin   = GPIO_PIN_5;\nio.Mode  = GPIO_MODE_OUTPUT_PP;\nio.Pull  = GPIO_NOPULL;\nio.Speed = GPIO_SPEED_FREQ_LOW;\nHAL_GPIO_Init(GPIOA, &io);\nfor (;;) { HAL_GPIO_TogglePin(GPIOA, GPIO_PIN_5); HAL_Delay(500); }',
      rel: ['CN5.6', 'CN10.11', 'SB6', 'Q1'],
      src: ['UM section 7.6.1', 'SCH sheet 5'],
    },
    {
      id: 'LD3', shape: 'led', x: 61.6, y: 12.7, w: 1.7, h: 0.9, color: 'green',
      title: 'LD3, 5V_PWR', sub: 'Green power LED',
      facts: [['Circuit', '5 V rail, R7 510 Ω, LED, ground']],
      body: [
        'Lit whenever the 5 V rail is up, which means the MCU section is powered and 5 V is available on CN6 pin 5 and CN7 pin 18.',
        'On USB power it turns on only after the PC has enumerated the ST-LINK. Dark with the cable plugged in means enumeration failed or [[JP5]] is on the wrong position.',
      ],
      rel: ['JP5', 'CN6.5', 'CN7.18'],
      src: ['UM section 7.6.1', 'SCH sheet 6'],
    },
    {
      id: 'LD4', shape: 'led', x: 46.9, y: 4.4, w: 0.9, h: 1.7, color: 'red',
      title: 'LD4, OC', sub: 'Red USB over-current LED',
      facts: [['Driven by', 'FAULT output of the power switch [[U4]], through R1 1 kΩ']],
      body: [
        'Lights when the board draws more than 500 mA from the ST-LINK USB port and the switch starts limiting.',
        'If you see it, something is shorted or the load is too large for USB: power the board from E5V or VIN instead.',
      ],
      rel: ['U4', 'JP5'],
      src: ['UM section 7.6.1', 'SCH sheet 7'],
    },
    {
      id: 'U4', shape: 'sot23', x: 47.9, y: 10.9, w: 2.9, h: 1.6,
      title: 'STMPS2151STR', sub: 'Current-limited USB power switch',
      facts: [
        ['In / out', '5V_USB_CHGR in, 5V_USB_STLK out'],
        ['Limit', '500 mA'],
        ['Enable', 'T_PWR_EN from the ST-LINK MCU, 10 kΩ pull-down'],
        ['Fault', 'drives [[LD4]]'],
      ],
      body: [
        'Stands between the USB connector and the board 5 V rail. It stays off until the ST-LINK has enumerated, which keeps the board within the 100 mA a USB host allows before configuration.',
        'It also protects the PC: a short on the board trips the limit instead of the host port.',
      ],
      rel: ['CN1', 'LD4', 'JP5', 'U5'],
      src: ['UM section 7.4, Figure 10', 'SCH sheet 7'],
    },
    {
      id: 'U7', shape: 'sot23', x: 45.9, y: 20.6, w: 2.9, h: 1.6,
      title: 'LD3985M33R', sub: '3.3 V regulator for the ST-LINK, 150 mA',
      facts: [['Output', '3V3_STLK'], ['Input', 'USB VBUS, E5V or 5V_VIN through Schottky diodes D1, D2, D3 (BAT60J)']],
      body: [
        'Gives the debugger its own 3.3 V supply, separate from the target, so the ST-LINK keeps running while you measure or cut the target supply.',
        'The three diodes OR the possible 5 V sources together. That is why the ST-LINK still works when the board is powered from E5V or VIN, and why it is dead when you feed 3.3 V in directly.',
      ],
      rel: ['U5', 'D1'],
      src: ['SCH sheet 7'],
    },
    {
      id: 'D1', shape: 'chip', x: 49.6, y: 20.0, w: 1.8, h: 5.2, label: 'D1-D3',
      title: 'D1, D2, D3', sub: 'BAT60J Schottky diodes',
      body: ['Diode-OR of the three 5 V sources (USB VBUS, E5V, 5V_VIN) into the ST-LINK regulator [[U7]].'],
      rel: ['U7'],
      src: ['SCH sheet 7'],
    },
    {
      id: 'U11', shape: 'sot223', x: 22.8, y: 39.85, w: 3.6, h: 6.5,
      title: 'LD1117S50TR', sub: '5 V linear regulator for VIN',
      facts: [
        ['Input', 'VIN, 7 V to 12 V'],
        ['Output', '5V_VIN, selected with [[JP5]] on [3-4]'],
        ['Capacitors', '10 µF in, 10 µF out'],
        ['Package', 'SOT-223'],
      ],
      body: [
        'Turns the Arduino VIN input into 5 V. Being linear, it dissipates (VIN - 5 V) x current as heat, which is why the manual derates it: 800 mA at 7 V but only 250 mA above 9 V.',
      ],
      rel: ['CN6.8', 'CN7.24', 'JP5'],
      src: ['UM Table 6, Figure 11', 'SCH sheet 6'],
    },
    {
      id: 'U12', shape: 'dfn', x: 32.6, y: 38.5, w: 3, h: 3,
      title: 'LD39050PU33R', sub: '3.3 V regulator, 500 mA',
      facts: [
        ['Input', '5 V rail'],
        ['Output', '3V3 through [[SB5]], then VDD through [[JP6]]'],
        ['Capacitors', '1 µF and 100 nF on each side'],
        ['Package', 'DFN6, 3 x 3 mm'],
      ],
      body: [
        'Main low-noise 3.3 V regulator for the MCU and for shields.',
        'Open [[SB5]] to take it out of circuit when supplying 3.3 V externally.',
      ],
      rel: ['JP6', 'SB5', 'CN6.4', 'CN7.16'],
      src: ['UM Figure 9', 'SCH sheet 6'],
    },
    {
      id: 'U14', shape: 'sot23', x: 46.3, y: 61.9, w: 2.9, h: 1.6,
      title: 'TL1431CL5T', sub: 'Precision voltage reference for VREF+',
      facts: [
        ['Output', 'VREF = 2.5 V x (1 + R33 / R34) = 2.5 x (1 + 10k / 33k) = 3.25 V'],
        ['2.5 V option', 'fit [[SB14]] and remove R34'],
        ['Resistors', 'R33 10 kΩ and R34 33 kΩ, 0.5 %'],
        ['Buffer', 'transistor Q2 (9013 NPN), fed from the 5 V rail through R35 180 Ω'],
        ['Device', 'adjustable shunt reference, 1 mA to 100 mA, 0.2 Ω typical dynamic impedance'],
      ],
      body: [
        'Generates a stable, temperature-compensated reference for the ADCs and DACs, independent of the noisy digital 3.3 V rail.',
        'It reaches the MCU when [[JP8]] is on [1-2] (the default), which is why the ADC full scale is 3.25 V out of the box.',
      ],
      rel: ['JP8', 'SB14', 'CN5.8', 'CN10.7', 'Q2'],
      src: ['UM section 7.6.3', 'SCH sheet 6'],
    },
    {
      id: 'Q2', shape: 'sot23s', x: 50.6, y: 58.0, w: 1.4, h: 2.4,
      title: 'Q2', sub: '9013 NPN transistor, VREF buffer',
      body: ['Pass transistor of the VREF circuit around [[U14]].'],
      rel: ['U14'],
      src: ['SCH sheet 6'],
    },
    {
      id: 'Q1', shape: 'sot23s', x: 47.6, y: 38.1, w: 1.4, h: 2.4,
      title: 'Q1', sub: '9013 NPN transistor, LD2 driver',
      body: ['Switches the user LED [[LD2]]. Base from PA5 through SB6 and R29 (47 kΩ), with R28 (100 kΩ) to ground so the LED stays off while the pin floats.'],
      rel: ['LD2', 'SB6'],
      src: ['SCH sheet 5'],
    },
    {
      id: 'X1', shape: 'xtal', x: 29.6, y: 23.3, w: 2.5, h: 2.0,
      title: 'X1', sub: '25 MHz oscillator for the ST-LINK',
      body: ['Clock source of the ST-LINK MCU [[U5]]. It has nothing to do with the target clock.'],
      rel: ['U5'],
      src: ['UM Figure 4', 'SCH sheet 7'],
    },
    {
      id: 'X2', shape: 'xtal', x: 28.0, y: 68.9, w: 3.2, h: 1.5,
      title: 'X2', sub: '32.768 kHz crystal, LSE',
      facts: [
        ['Part', 'NDK NX3215SA-32.768kHz-EXS00A-MU00525'],
        ['Spec', '32.768 kHz, 6 pF load, 20 ppm'],
        ['Load capacitors', 'C57 and C58, 5.1 pF'],
        ['MCU pins', 'PC14-OSC32_IN through [[SB31]], PC15-OSC32_OUT through [[SB30]]'],
      ],
      body: [
        'Watch crystal for the low-speed external oscillator. It gives the RTC an accurate time base and can trim the internal oscillators.',
        'Because it occupies PC14 and PC15, those two pins are not connected to the header by default. See [[guide:clocks|Clock sources]].',
      ],
      rel: ['CN7.25', 'CN7.27', 'SB30', 'SB31', 'SB29', 'SB32'],
      src: ['UM section 7.5.2', 'SCH sheet 3'],
    },
    {
      id: 'X3', shape: 'xtal', x: 34.3, y: 68.9, w: 2.0, h: 1.6,
      title: 'X3', sub: '24 MHz crystal, HSE',
      facts: [
        ['Part', 'NDK NX2016SA-24MHz-EXS00A-CS10820'],
        ['Spec', '24 MHz, 6 pF load, 20 ppm'],
        ['Load capacitors', 'C56 and C59, 6.8 pF'],
        ['MCU pins', 'PF0-OSC_IN through [[SB26]], PF1-OSC_OUT through [[SB25]]'],
        ['170 MHz recipe', 'PLL M = 6, N = 85, R = 2: 24 / 6 x 85 / 2 = 170 MHz'],
      ],
      body: [
        'Crystal for the high-speed external oscillator. Set `HSE_VALUE` to 24000000 in your project; older Nucleo-64 boards used an 8 MHz clock from the ST-LINK instead, and code copied from them will run at the wrong speed.',
        'Because it occupies PF0 and PF1, those two pins are not connected to the header by default. See [[guide:clocks|Clock sources]].',
      ],
      rel: ['CN7.29', 'CN7.31', 'SB25', 'SB26', 'SB24', 'SB27', 'SB28'],
      src: ['UM section 7.5.1', 'SCH sheet 3'],
    },
    {
      id: 'U2', shape: 'chip', x: 35.3, y: 8.4, w: 1.8, h: 1.4, label: 'U2',
      title: 'U2, U3', sub: 'USB filter and protection',
      body: ['U2 is an ECMF02-2AMX6 common-mode filter with ESD protection on the USB data pair. U3 is an ESDA7P60-1U1M transient suppressor on VBUS.'],
      rel: ['CN1'],
      src: ['SCH sheet 7'],
    },
    {
      id: 'U6', shape: 'chip', x: 18.2, y: 14.5, w: 1.4, h: 1.9, label: 'U6',
      title: 'ESD protection arrays', sub: 'U1 and U6 (ESDALC6V1W5), U8, U9, U10',
      body: [
        'U6 protects the target debug lines (T_SWDIO, T_SWCLK, T_SWO, T_JTDI). U1 protects the ST-LINK side (its own SWD pair and the two VCP lines).',
        'Single-line diodes guard the reset net (U8, U10) and the user button (U9). They are ESDALC6V1-1U2 on revision C boards; revision D01 uses ESDZL5-1F4 instead.',
      ],
      rel: ['CN4'],
      src: ['SCH sheets 3 and 7', 'UM Table 19'],
    },
  ];

  /* ------------------------------------------------------------------ guides */
  N.guides = [
    {
      id: 'quickstart', title: 'Quick start',
      blurb: 'First power-up, in eight steps.',
      blocks: [
        { ol: [
          'Check the jumpers against the defaults: [[JP5]] on [1-2], [[JP6]] fitted, [[JP3]] fitted, [[JP8]] on [1-2], [[JP1]] and [[JP7]] open.',
          'Install the ST-LINK driver if your PC needs one (Windows 7 and 8 do; Windows 10 and later, Linux and macOS do not).',
          'Connect [[CN1]] to the PC with a USB Micro-B **data** cable.',
          '[[LD3]] (green, 5V_PWR) and [[LD1]] (red, COM) light up, and [[LD2]] (green, USER) blinks: the factory demo is running.',
          'Press the blue [[B1]] button.',
          'The blink pattern of LD2 changes with each press.',
          'Get the examples from the STM32CubeG4 package.',
          'Build your own application with STM32CubeIDE, IAR EWARM or Keil MDK-ARM.',
        ] },
        { note: 'On Linux the board appears as a mass-storage drive plus a serial port, usually `/dev/ttyACM0`. Add your user to the `dialout` group (or install the ST udev rules) to open it without root.' },
        { src: ['UM section 6.1, section 7.3.1'] },
      ],
    },
    {
      id: 'power', title: 'Power supply',
      blurb: 'Five ways to power the board, and their limits.',
      blocks: [
        { p: 'One 5 V source is chosen with [[JP5]]. From it [[U12]] makes 3.3 V, which reaches the MCU through [[JP6]].' },
        { table: {
          head: ['Source', 'Where', 'JP5', 'Limits'],
          rows: [
            ['USB through ST-LINK (default)', '[[CN1]]', '[1-2]', '5 V, 500 mA max, needs enumeration'],
            ['VIN', '[[CN6.8|CN6-8]], [[CN7.24|CN7-24]]', '[3-4]', '7 V to 12 V; 800 mA at 7 V, 450 mA to 9 V, 250 mA to 12 V'],
            ['E5V', '[[CN7.6|CN7-6]]', '[5-6]', '4.75 V to 5.25 V, 500 mA'],
            ['USB charger', '[[CN1]]', '[7-8]', '5 V, no debug'],
            ['3V3', '[[CN6.4|CN6-4]], [[CN7.16|CN7-16]]', 'none', '3.0 V to 3.6 V, 1.3 A, no ST-LINK'],
          ],
        } },
        { h: 'USB power in detail' },
        { p: 'Before enumeration a host only allows 100 mA, so only the ST-LINK is powered. During enumeration the board asks for 500 mA. If the host agrees, the ST-LINK turns on the switch [[U4]], [[LD3]] lights and the board plus shields may draw up to 500 mA. If the host refuses, the switch stays off and the MCU section is not powered.' },
        { warn: 'If the board and its shields need more than 300 mA in total, the manual requires an external supply (E5V, VIN or 3.3 V).' },
        { p: 'Over 500 mA the switch limits the current and the red [[LD4]] lights.' },
        { h: 'Debugging on external power' },
        { p: 'With VIN or E5V the ST-LINK can still program and debug, but the order matters:' },
        { ol: [
          'Set JP5: [5-6] for E5V, [3-4] for VIN.',
          'Connect the external supply.',
          'Switch it on (7 V to 12 V on VIN, or 5 V on E5V).',
          'Check that [[LD3]] is on.',
          'Only now connect the USB cable.',
        ] },
        { p: 'Plug USB in first and the board may try to run from the PC: the PC can limit or cut the current, or enumeration can fail because the port cannot grant what the board asks for.' },
        { note: 'Any external supply must be a safety extra-low voltage source with limited power (EN 62368-1).' },
        { src: ['UM section 7.4, Tables 6 to 9, Figures 9 to 14, section 7.4.1'] },
      ],
    },
    {
      id: 'clocks', title: 'Clock sources',
      blurb: 'HSE 24 MHz, LSE 32.768 kHz, and how to free their pins.',
      blocks: [
        { h: 'HSE, high-speed external clock (PF0, PF1)' },
        { table: {
          head: ['Option', 'Fit', 'Open'],
          rows: [
            ['Crystal [[X3]], 24 MHz (default)', '[[SB25]], [[SB26]]', 'SB24, SB27, SB28'],
            ['8 MHz MCO from the ST-LINK', '[[SB27]]', 'SB24, SB25, SB26, SB28'],
            ['External clock on [[CN7.29|CN7 pin 29]] (PF0)', '[[SB28]]', 'SB24, SB25, SB26, SB27'],
            ['No HSE: PF0 and PF1 are I/Os', '[[SB24]], [[SB28]]', 'SB25, SB26, SB27'],
          ],
        } },
        { p: 'The crystal is an NDK NX2016SA, 24 MHz, 6 pF, 20 ppm, with 6.8 pF load capacitors (C56, C59).' },
        { note: 'Set `HSE_VALUE` to 24000000. A common 170 MHz setup is PLLM = 6, PLLN = 85, PLLR = 2.' },
        { h: 'LSE, low-speed external clock (PC14, PC15)' },
        { table: {
          head: ['Option', 'Fit', 'Open'],
          rows: [
            ['Crystal [[X2]], 32.768 kHz (default)', '[[SB30]], [[SB31]]', 'SB29, SB32'],
            ['External clock on [[CN7.25|CN7 pin 25]] (PC14)', '[[SB29]], [[SB32]]', 'SB30, SB31'],
            ['No LSE: PC14 and PC15 are I/Os', '[[SB29]], [[SB32]]', 'SB30, SB31'],
          ],
        } },
        { p: 'The crystal is an NDK NX3215SA, 32.768 kHz, 6 pF, 20 ppm, with 5.1 pF load capacitors (C57, C58).' },
        { h: 'Internal clocks' },
        { p: 'The MCU also has a 16 MHz RC oscillator (HSI16, ±1 %), a 48 MHz RC for USB (HSI48) and a 32 kHz RC (LSI, ±5 %). They need no board hardware and no pins.' },
        { src: ['UM section 7.5', 'SCH sheet 3', 'DS features'] },
      ],
    },
    {
      id: 'serial', title: 'Serial ports and the virtual COM port',
      blurb: 'Which UART goes to the PC and which goes to D0/D1.',
      blocks: [
        { p: 'Two UARTs are pre-wired, and solder bridges decide where each one goes.' },
        { table: {
          head: ['UART', 'Pins', 'Default destination'],
          rows: [
            ['LPUART1', 'PA2 TX, PA3 RX (AF12)', 'ST-LINK virtual COM port, to the PC over USB'],
            ['USART1', 'PC4 TX, PC5 RX (AF7)', 'Arduino [[CN9.2|D1]] / [[CN9.1|D0]] and [[CN10.35|CN10 pins 35]] / [[CN10.37|37]]'],
          ],
        } },
        { p: 'So `printf` to the PC goes through **LPUART1**, and a shield that talks serial on D0/D1 uses **USART1**. They are independent and can run at the same time.' },
        { h: 'Swapping them' },
        { table: {
          head: ['Goal', 'Fit', 'Open'],
          rows: [
            ['USART1 to Arduino D1/D0 (default)', '[[SB13]], [[SB19]]', 'SB12, SB20, SB18, SB22'],
            ['USART1 to the virtual COM port', '[[SB12]], [[SB20]]', 'SB13, SB19, SB17, SB23'],
            ['LPUART1 to the virtual COM port (default)', '[[SB17]], [[SB23]]', 'SB18, SB22, SB12, SB20'],
            ['LPUART1 to Arduino D1/D0', '[[SB18]], [[SB22]]', 'SB17, SB23, SB13, SB19'],
          ],
        } },
        { note: 'In the default setup PA2 and PA3 reach no header at all. They are only on the debug connector [[CN4]], pins 14 and 13.' },
        { note: 'LPUART1 clocked from LSE tops out at 9600 baud. For 115200 baud keep its clock on PCLK1, HSI16 or SYSCLK, which is the STM32CubeMX default.' },
        { src: ['UM section 7.6.5, Tables 10 and 11', 'SCH sheet 3'] },
      ],
    },
    {
      id: 'debug', title: 'Programming and debugging',
      blurb: 'On-board ST-LINK/V3E, SWD pins, external probes.',
      blocks: [
        { p: 'The top section of the board is a complete ST-LINK/V3E built around [[U5]]. It offers serial-wire debug (SWD) with trace (SWO), a virtual COM port, and a mass-storage drive for drag-and-drop programming.' },
        { table: {
          head: ['Signal', 'MCU pin', 'Bridge', 'Also on'],
          rows: [
            ['SWDIO', '[[PA13]]', '[[SB40]]', '[[CN7.13|CN7-13]], [[CN4.4|CN4-4]]'],
            ['SWCLK', '[[PA14]]', '[[SB41]]', '[[CN7.15|CN7-15]], [[CN4.6|CN4-6]]'],
            ['SWO', '[[PB3]]', '[[SB15]]', '[[CN9.4|D3]], [[CN10.31|CN10-31]], [[CN4.8|CN4-8]]'],
            ['NRST', 'PG10', '[[JP3]]', '[[CN6.3|CN6-3]], [[CN7.14|CN7-14]], [[CN4.12|CN4-12]]'],
            ['JTDI', '[[PA15]]', '[[SB9]]', '[[CN4.10|CN4-10]] (external probes only)'],
          ],
        } },
        { h: 'Using an external probe' },
        { ol: [
          'Simplest: keep the ST-LINK running. Power the board, wait until [[LD1]] is steady red, then connect the probe to [[CN4]].',
          'Cleanest: fit [[JP1]] so the ST-LINK MCU is held in reset and all its pins float, then connect the probe to CN4.',
        ] },
        { h: 'USB identification' },
        { p: 'Vendor 0483, product 374E (without bridge functions) or 374F (with bridge functions). If an interface shows up as "Unknown" on Windows, install the driver and update the "USB Composite Device" entry.' },
        { note: 'The ST-LINK firmware can be upgraded over USB. Do it once when the board is new: the manual recommends checking st.com before first use.' },
        { src: ['UM section 7.3, Table 5, Table 14', 'SCH sheet 7'] },
      ],
    },
    {
      id: 'boot', title: 'Boot modes',
      blurb: 'Main flash, system bootloader, and what BOOT0 does here.',
      blocks: [
        { p: 'At reset the STM32G474 picks one of three places to start: user flash, system memory (the built-in bootloader) or SRAM. The choice comes from BOOT0 and the nBOOT1 option bit.' },
        { p: 'BOOT0 itself can come from the pin [[PB8]] or from an option bit. The manual states that BOOT0 is not connected by default and "the BOOT0 function is done by SW": option byte nSWBOOT0 must be 0 and nBOOT0 must be 1. The result is a boot from main flash every time, with PB8 free for I/O.' },
        { warn: 'Read the option bytes once with STM32CubeProgrammer. If nSWBOOT0 is 1, the level on PB8 at reset decides the boot mode, and PB8 is also D15 / I2C1_SCL: a shield with an I2C pull-up will then hold it high and the MCU starts the bootloader instead of your code.' },
        { h: 'Getting into the system bootloader' },
        { ul: [
          'From software: jump to system memory, or program nBOOT0 = 0 with STM32CubeProgrammer and reset.',
          'From the pin: set nSWBOOT0 = 1 so the pin is sampled, then hold PB8 high at reset. [[CN7.7|CN7 pin 7]] (PB8) and [[CN7.5|CN7 pin 5]] (VDD) are neighbours, so a jumper cap across them does it. Fit [[JP7]] to give the pin a 10 kΩ pull-down for normal boots.',
        ] },
        { p: 'The bootloader accepts firmware over USART, I2C, SPI and USB DFU.' },
        { note: 'With the ST-LINK on board you rarely need the bootloader: SWD programming works regardless of the boot configuration.' },
        { src: ['UM Table 16 note 2, Table 4', 'DS section 3.7', 'SCH sheet 3'] },
      ],
    },
    {
      id: 'analog', title: 'Analog reference and ADC scaling',
      blurb: 'Why full scale is 3.25 V, and how to change it.',
      blocks: [
        { p: 'The ADCs and DACs measure against VREF+ (MCU pin 28), selected by [[JP8]].' },
        { table: {
          head: ['JP8', 'VREF+', 'Notes'],
          rows: [
            ['[1-2] (default)', '3.25 V', 'From the TL1431 reference [[U14]]. Quiet and stable.'],
            ['[1-2], [[SB14]] fitted, R34 removed', '2.5 V', 'Finer LSB, smaller input range.'],
            ['[2-3]', 'VDD, about 3.3 V', 'Ratiometric to the supply; needed for a full IDD reading.'],
          ],
        } },
        { p: 'With 12-bit resolution and the default reference, one LSB is 3.25 V / 4096, about 0.79 mV: `V = code * 3.25 / 4095`.' },
        { warn: 'Analog inputs must stay at or below VREF+ to convert correctly, and below VDDA + 0.3 V to be safe. A 3.3 V signal reads as full scale against a 3.25 V reference.' },
        { p: 'VDDA is filtered from VDD by ferrite bead L1 and VREF+ by L2; [[SB8]] and [[SB10]] bypass them. Analog ground is on [[CN10.32|CN10 pin 32]].' },
        { p: 'Arduino analog inputs: A0 PA0 (ADC1/2 IN1), A1 PA1 (ADC1/2 IN2), A2 PA4 (ADC2 IN17), A3 PB0 (ADC3 IN12 or ADC1 IN15), A4 PC1 (ADC1/2 IN7), A5 PC0 (ADC1/2 IN6).' },
        { src: ['UM section 7.6.3, Table 15', 'SCH sheets 4 and 6'] },
      ],
    },
    {
      id: 'shields', title: 'Shields and 5 V signals',
      blurb: 'Arduino Uno V3 compatibility and which pins tolerate 5 V.',
      blocks: [
        { p: 'The four Arduino sockets ([[CN5]], [[CN6]], [[CN8]], [[CN9]]) follow the Uno V3 layout, so most shields fit. The board is a 3.3 V system: IOREF is 3.3 V and every output swings to 3.3 V.' },
        { p: 'Inputs are a mixed bag. Pins with an FT structure accept 5 V; pins with a TT structure are limited to VDD + 0.3 V and can be damaged by a 5 V signal. Use the **5 V tolerant** and **3.6 V max** highlights above the board to see which is which.' },
        { dyn: 'ttArduino' },
        { warn: 'Even on FT pins, 5 V tolerance needs the internal pull-up and pull-down switched off, and it does not apply while the pin is used in analog mode.' },
        { p: 'Total current into or out of all I/Os together must stay under 100 mA, and 20 mA is the absolute maximum for one pin. For normal logic levels the datasheet specifies 8 mA per pin.' },
        { src: ['UM section 8.3', 'DS Tables 12, 14, 15, 17, 55'] },
      ],
    },
    {
      id: 'history', title: 'Board revisions and known limitations',
      blurb: 'Product history from the manual.',
      blocks: [
        { table: {
          head: ['Product ID', 'MCU revision', 'Board', 'Change'],
          rows: [
            ['NUG474RE$AT1', 'Z', 'MB1367-G474RE-C04', 'Initial revision'],
            ['NUG474RE$AT2', 'Y', 'MB1367-G474RE-C04', 'MCU silicon revision changed'],
            ['NUG474RE$AT3', 'X', 'MB1367-G474RE-C04', 'MCU silicon revision changed'],
            ['NUG474RE$AT4', 'X', 'MB1367-G474RE-C04', 'Carton box replaces plastic blister'],
            ['NUG474RE$CT1', 'X or 2', 'MB1367-G474RE-D01', 'Board revision and sticker format changed'],
          ],
        } },
        { p: 'The product ID and the board reference (for example MB1367-G474RE-C04) are printed on the stickers on the board. Revision D01 replaced several obsolete parts, among them the ESDALC6V1-1U2 diodes (now ESDZL5-1F4), with an impact on the PCB.' },
        { warn: 'NUG474RE$AT1 boards with serial numbers A191300001 to A191304602: the factory trimming of OPAMP1, OPAMP2 and OPAMP4 is wrong, giving a large input offset. Calibrate those op-amps in software (the procedure is in RM0440 and is implemented in STM32CubeG4).' },
        { p: 'MCU errata sheet: ES0430 (STM32G471xx/473xx/474xx/483xx/484xx).' },
        { src: ['UM section 10.2, Table 18, Table 19'] },
      ],
    },
  ];

  /* ------------------------------------------------------------------ things worth knowing, shown on the overview */
  N.gotchas = [
    ['ADC full scale is 3.25 V', 'VREF+ comes from a 3.25 V reference by default, not from the 3.3 V rail.', 'guide:analog'],
    ['The USER button reads 1 when pressed', 'B1 pulls PC13 up to VDD; a pull-down on the board holds it low otherwise.', 'B1'],
    ['The PC serial port is LPUART1 on PA2/PA3', 'D0 and D1 are a different UART (USART1 on PC5/PC4). PA2 and PA3 reach no header by default.', 'guide:serial'],
    ['Not every Arduino pin is 5 V tolerant', 'Pins with a TT structure top out at VDD + 0.3 V. Check before wiring a 5 V shield.', 'guide:shields'],
    ['The HSE crystal is 24 MHz', 'Not the 8 MHz of older Nucleo-64 boards. Set HSE_VALUE accordingly.', 'X3'],
    ['Four header pins are disconnected by default', 'CN7 pins 25, 27, 29 and 31 (PC14, PC15, PF0, PF1) belong to the crystals until you move solder bridges.', 'guide:clocks'],
    ['LD2 shares PA5 with D13 and SPI1_SCK', 'The LED follows the SPI clock unless you open SB6.', 'LD2'],
    ['D3 doubles as the SWO trace pin', 'PB3 is wired to the ST-LINK through SB15.', 'PB3'],
    ['PC13, PC14 and PC15 are weak outputs', '3 mA at most, 2 MHz, and never as a current source.', 'PC13'],
    ['USB gives you 500 mA at best', 'Above 300 mA for board plus shields, switch to an external supply.', 'guide:power'],
    ['D15 / SCL is also the BOOT0 pin', 'PB8 is sampled at reset unless option bit nSWBOOT0 is 0. A pull-up there can start the bootloader.', 'guide:boot'],
  ];
})(window.NUCLEO);
