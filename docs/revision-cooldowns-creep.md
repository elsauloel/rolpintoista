# ⏱ Revisión de los cooldowns de las habilidades de creep (2026-12-17)

Hoja de trabajo del pedido del dueño del 2026-12-16 (`lista-de-diseno.md`, «Revisión de los cooldowns de las skills de creep»).
Los números son **los del juego**, ya con el +1 del 2026-12-10 (`CD_MAS`). Un `*` = arranca en cooldown.

## Lo que hay hoy (236 habilidades del catálogo)

- Cooldown 3: 46 · cooldown 4: 154 · cooldown 5: 33 · cooldown 6: 1 · Excavar 1 (tal cual) · Chillido 0 (una vez por combate).
- El problema que vio el dueño: **la Bola de fuego (área de diámetro 3, 2d6 + ¼ Ef.Esp y Quemadura) tiene cooldown 4, y un misil a un solo
  rival (Lengua de fuego, Dardo helado…) tiene 5.** Lo mismo pasa con casi todas las áreas con daño: quedaron en 4, por debajo de los misiles.

## Criterio propuesto (de Claude, para que el dueño lo apruebe)

- **3 (rápidas)**: un ataque con arma con un plus chico; un Flash chico; provocar; una cura chica a uno.
- **4 (lentas)**: un ataque con arma con un efecto (Rengo, Sangrado, Sentado…); un hechizo a uno con daño y un estado común; un buff a uno; una trampa.
- **5 (muy lentas)**: **área con daño** (flor, cono, línea, onda); **control fuerte a uno** (Inmovilizado, Parálisis, cortar el turno); **buff a todo
  el grupo**; los misiles (ya están).
- **5 que arranca en cooldown**: lo más grande (área de diámetro 5 con daño, curas grandes en área, sueño en área, Tormenta arcana).

## Propuesta de cambios

**De 4 a 5 — área con daño:** Bola de fuego · Hálito polar y Aliento helado · Andanada arcana · Cadena de rayos · Lanza arcana · Nova arcana ·
Ráfaga de viento · Grito espeluznante · Abanico · Muro de fuego · Nube tóxica y Nube de metano · Avalancha.

**De 4 a 5 que arranca en cooldown:** Lluvia de escarcha (diámetro 5 y deja el suelo congelado).

**De 4 a 5 — control fuerte a uno:** Prisión de hielo (la Red ya es 5) · Zap y Chispazo (Parálisis que no se esquiva) · Clavar a la pared
(Inmovilizado 3 turnos) · Takle y Estampida (saca 3 No2, empuja y corta el turno).

**De 4 a 5 — buff a todo el grupo:** Arenga · ¡A la carga! y Zumbido de la colmena · Redoble de tambores.

**De 3 a 4:** Smite (no se esquiva + Marcado) · Blindaje (absorbe 12; el Arrojo absorbe 10 y es 4) · Chorro de ácido (es el Escupitajo ácido, que
es 4) · Polvareda (es la Bomba de humo, que es 4) · Arrastrar y Lianas (2 No2, trae al rival y lo deja Desequilibrado).

**Dudosas (que decida el dueño):** Pisotón y Sonic Boom (área chica, pero Flash: en turno ajeno ya cuestan el doble) · Abrojos y Mina del cazador
(trampas de área con daño: hay que pisarlas) · Fotosíntesis voraz 5 contra Segundo aliento 4 (es la misma habilidad).

## Los creeps ya puestos en una partida

Propuesta: **ponerlos al día solos**, como se hizo con los misiles (`CreepCalculo.migrarPielYMisiles`), pero **solo si su cooldown sigue igual al
de fábrica de antes** (si el GM lo cambió a mano, no se toca).

## Respuestas del dueño (2026-12-17) y cómo quedó

- «5 y que arranque en cooldown me parece mucho. 4 y que arranque me parece un buen número. El resto me parece bien.» → la Lluvia de escarcha
  queda en **4 y arranca en cooldown**; lo demás, como la propuesta.
- Fotosíntesis voraz y Segundo aliento: **las dos en 4**.
- Polvareda: «lo dejo a criterio de revisión» → **4**, como la Bomba de humo; con el mismo criterio, el **Chorro de ácido a 4**, como el Escupitajo ácido.
- Las dudosas sin respuesta (Pisotón, Sonic Boom, Abrojos, Mina del cazador) quedan como estaban (4).
- Flash de un creep con cooldown en turno ajeno (regla del 2026-12-11, para que no se confunda): el cooldown sube un 50 % (mínimo +1) **y además**
  paga el SP de la habilidad; nunca cuesta No2.
- Las 20 que ya eran «5 y arranca en cooldown» (dueño: «sí, pasalas a 4 y que arranquen en cooldown»): **4 y arrancan en cooldown** — Adrenalina,
  Aguja del desamparo, Anulación, Aura sanadora, Confusión, Círculo de sanación, Degollar, Destripar, Esporas somníferas, Golpe en la sien, Llamar al
  rayo, Mandíbula trituradora, Oleada sanadora, Polen somnífero, Puñalada trapera, Red, Red de seda, Tajo de carnicero, Tela de araña, Tormenta arcana.
  El Mordisco al talón (sale de la Puñalada trapera) sigue en 4 sin arrancar, como lo dejó el dueño. El **Milagro** (era 6 y arrancaba) también pasa a **4 y arranca** (dueño, 2026-12-17: «pasala a 4 y que arranque en cooldown»).

**Programado (2026-12-17):** `CD_REVISION` en `comun/skills-creep-base.js` (después de SINTESIS; las variantes del bestiario lo heredan, la
Avalancha y la Fotosíntesis en su ajuste) y `CreepCalculo.migrarCooldowns1217` (los guardados: solo si su cooldown es el de fábrica de antes, la
receta o la receta + 1; una vez, `cdRev1217`; el cooldown activo no sube). Prueba en `comun/pruebas.html` («⏱ Revisión de los cooldowns»).
