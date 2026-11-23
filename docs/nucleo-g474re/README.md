# NUCLEO-G474RE board explorer

An interactive map of the ST NUCLEO-G474RE (MB1367). Zoom into the board, hover any pin or part for a summary, click it for everything known about it.

## Open it

Nothing to install and no build step. Open `index.html` in a browser:

```sh
xdg-open docs/nucleo-g474re/index.html
```

It runs straight from disk and needs no network. If you would rather serve it:

```sh
python3 -m http.server -d docs/nucleo-g474re 8000    # then http://localhost:8000
```

## What is in it

- **Top side**: every header pin (ST morpho, Arduino, debug connector), all 64 MCU leads, jumpers, buttons, LEDs, regulators and crystals.
- **Bottom side**: the 41 solder bridges with their default state.
- **Per pin**: where it appears on the headers, what the board uses it for, the solder bridges in its path, the full alternate-function table with HAL constants, analog functions, I/O structure and voltage tolerance, drive limits, reset state, EXTI line, names in HAL / LL / Arduino / Mbed / Zephyr, and copyable HAL snippets.
- **Highlight buttons**: show every pin that is 5 V tolerant, an ADC input, a UART, an I2C pin and so on.
- **Search**: pin names (`PA5`), Arduino names (`D13`), signals (`I2C1_SCL`), parts (`JP5`, `SB17`).
- **Guides**: power options, clocks, serial ports, debugging, boot modes, the ADC reference, shields and 5 V, board revisions.

Keys: `/` search, `+` `-` `0` zoom and fit, arrows pan, `Esc` clears. Each view has its own link (for example `index.html#CN5.6`).

## Files

| File | Contents |
|------|----------|
| `index.html`, `style.css`, `app.js` | The page: drawing, zoom and pan, panel, search |
| `board-data.js` | Hand-written board data: connectors, jumpers, solder bridges, parts, guides |
| `mcu-data.js` | Generated: the 64 pins of the STM32G474RET6 with alternate functions |
| `tools/gen_mcu_data.py` | Rebuilds `mcu-data.js` from ST's pin database |
| `assets/` | The two board photos from the user manual, used by the Photo button |

To add your own notes to a pin, edit its entry in `N.gpio` in `board-data.js`.

## Sources

- UM2505 Rev 7, the user manual (`NUCLEO-G474RE.pdf` in this folder): pinouts, jumpers, solder bridges, power, clocks.
- DS12288 Rev 6, the STM32G474 datasheet: I/O structures, voltage and current limits.
- MB1367-G474RE-C04 schematic: button and LED circuits, regulators, part numbers.
- [STM32_open_pin_data](https://github.com/STMicroelectronics/STM32_open_pin_data): alternate-function numbers and HAL macro names.

## Limits

- Header pins are placed from the mechanical drawing. Other parts and the solder bridges are scaled off the manual's photos, so their positions are approximate. On the board, go by the silkscreen label.
- Default solder-bridge states are the ones printed in bold in the manual. A board that has been reworked may differ.
- The schematic used is revision C04. Revision D01 boards swapped some protection diodes.
