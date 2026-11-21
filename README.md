# Vault 87

> *"War never changes. Neither does the urge to wire things up and see what happens."*

Vault 87 is my lab: a place to learn, break things, and build things in embedded systems, digital design, and hardware.

The name is an homage to **Vault 87** from *Fallout 3*, the vault where the Forced Evolutionary Virus (FEV) was tested. It's about raw, unfiltered experimentation. Results are mixed, and some of them turn into monsters.

## What lives here

| Directory | Domain | Notes |
|-----------|--------|-------|
| [`stm32/`](stm32/) | STM32 microcontrollers | Firmware experiments, peripherals, bring-up, RTOS, low-level C |
| [`fpga/`](fpga/) | FPGA / digital design | HDL, simulation, synthesis, soft cores |
| [`pcb/`](pcb/) | PCB design | Schematics, layouts, footprints, fab outputs |
| [`docs/`](docs/) | Notes and references | Learning notes, datasheet summaries, write-ups, lessons learned |

More will get added as new interests take hold.

## Current subjects

| Subject | Hardware / tools |
|---------|------------------|
| STM32 | NUCLEO-G474RE, STM32CubeIDE / CubeMX, arm-none-eabi-gcc, OpenOCD |
| FPGA | TBD |
| PCB | TBD (KiCad) |

*Update this table as the toolchain settles.*

## Layout conventions

Each experiment gets its own folder, named so it still makes sense in a year:

```text
stm32/nucleo-g474re/          # <domain>/<board-or-target>[-<what-it-does>]
fpga/blinky-sim/
pcb/stm32-breakout-v1/
```

Every experiment folder should have a short `README.md` covering:

1. **Goal**: what I was trying to learn or build
2. **Setup**: hardware, toolchain, wiring
3. **Result**: what happened, including failures
4. **Takeaways**: what I'd do differently

Failed experiments stay in. A dead end that's written up is still useful.

## Rules of the Vault

- Experiments are allowed to fail. Write down why they did.
- Commit early and often. Clean up later, or never.
- Source, project files, and notes go in git. Build artifacts and tool caches do not (see [`.gitignore`](.gitignore)).
- Datasheets and large binary captures stay out of the repo. Link to them in notes instead.
- Don't commit credentials, tokens, or anything private.
- If something becomes a monster worth keeping, give it its own repo.

## Status

Active, unstructured, and learning.

## License

[MIT](LICENSE). Use anything here, but there's no warranty, and hardware can hurt you. Double-check voltages, polarity, and mains before you power something up.
