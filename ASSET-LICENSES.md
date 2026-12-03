# Licenze degli asset 3D

Gli avatar dei visitatori nella sala 3D provengono dalla **Microsoft Rocketbox Avatar Library**, rilasciata con licenza **MIT**.
La licenza consente di usare, modificare e ridistribuire i modelli, anche per scopi commerciali, a condizione di includere l'avviso di copyright e il testo della licenza (riportato sotto).

Fonte: https://github.com/microsoft/Microsoft-Rocketbox

| File in `museum-frontend/public/models/` | Personaggio originale |
|---|---|
| `donna-1.glb` | `Assets/Avatars/Adults/Female_Adult_01` |
| `donna-2.glb` | `Assets/Avatars/Adults/Female_Adult_05` |
| `donna-3.glb` | `Assets/Avatars/Adults/Female_Adult_08` |
| `donna-4.glb` | `Assets/Avatars/Adults/Female_Adult_17` |
| `uomo-1.glb` | `Assets/Avatars/Adults/Male_Adult_02` |
| `uomo-2.glb` | `Assets/Avatars/Adults/Male_Adult_06` |
| `uomo-3.glb` | `Assets/Avatars/Adults/Male_Adult_08` |
| `uomo-4.glb` | `Assets/Avatars/Adults/Male_Adult_12` |
| `attesa-donna.glb` | `Assets/Animations/all_animations_max_motextr_static`: `f_idle_neutral_01`, `f_idle_neutral_02`, `f_idle_breathe_01`, `f_idle_look_around_01` |
| `attesa-uomo.glb` | `Assets/Animations/all_animations_max_motextr_static`: `m_idle_neutral_01`, `m_idle_neutral_02`, `m_idle_breathe_01`, `m_idle_look_around_01` |

## Modifiche apportate

- Convertiti da FBX a GLB; geometria semplificata e quantizzata, texture ridotte (1024 px) e convertite in WebP, senza mappe normali e speculari.
- Dalle animazioni sono state tenute solo le rotazioni delle ossa del corpo, a 15 fotogrammi al secondo.

Gli avatar e le animazioni usati nelle versioni precedenti del progetto (Ready Player Me e Avaturn) sono stati rimossi.

## Testo della licenza

```
MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
