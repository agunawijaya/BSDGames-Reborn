# Port ADRs — `robots / procedural-web`

Architecture Decision Records specific to this port. Root and game-level
defaults apply unless an ADR here overrides them. Every ADR lists the
options that were considered and why they lost.

## Index

| ADR | Title | Status | Date |
|---|---|---|---|
| [001](./001-tech-stack.md) | Tech stack: DOM-free engine + vendored Three.js + GLSL, zero build | Accepted | 2026-09-24 |
| [002](./002-zero-raster-assets.md) | Zero raster assets: every pixel and every sound comes from code | Accepted | 2026-09-24 |
| [003](./003-art-direction-pied-type.md) | Art direction: "Pied Type", robots set in wood and lead | Accepted | 2026-09-24 |
| [004](./004-ai-variants.md) | AI variants: Classic (default), Coordinated, Hunter-killer | Accepted | 2026-09-24 |
| [005](./005-wait-semantics.md) | `w` is the original risky wait; safe wait is an opt-in extension | Accepted | 2026-09-24 |
| [006](./006-cheat-layers.md) | Two cheat layers: hint panel and Override | Accepted | 2026-09-24 |
| [007](./007-source-over-spec.md) | Where `spec.md` and the C disagree, this port follows the C | Accepted | 2026-09-24 |

## See also

- Root [ADR-002 Porting Philosophy](../../../../../../docs/decisions/002-porting-philosophy.md)
- Root [ADR-006 Multi-Port Architecture](../../../../../../docs/decisions/006-multi-port-architecture.md)
- Game-level decisions: [`../../../../docs/decisions/`](../../../../docs/decisions/)
- The three directions behind ADR 003: [`../art-direction.md`](../art-direction.md)
