# Respuestas numéricas — Práctica de Dinámica de Sistemas (SIS-424-1)

Generadas con los datos del enunciado (método de Euler). Los resultados de la PWA fueron verificados contra una implementación independiente en Python (diferencia máxima 0 en todas las series).

## Problema 1. Crecimiento viral de usuarios en una plataforma SaaS

- **1. Bucle dominante:** Con ka = 0.15 > kc = 0.05, el bucle de refuerzo (R) de referidos domina sobre el bucle de balance (B) del churn. Crecimiento neto = 0.10 mes⁻¹: crecimiento exponencial.
- **2. Usuarios al mes 12 y al mes 24 (base):** Mes 12: 1,569.2 usuarios · Mes 24: 4,924.9 usuarios. (Exacto continuo: 1,660.1 y 5,511.6; la diferencia es el error de Euler con Δt = 1.)
- **3. What-If: churn 0.18 desde el mes 13:** Mes 12: 1,569.2 (igual a la base) · Mes 24: 1,088.8 (vs 4,924.9 en la base). Desde el mes 13 el crecimiento neto pasa a -0.03 mes⁻¹: el bucle B domina y la plataforma se contrae.
- **Dato adicional:** En la base los usuarios superan 3,000 recién en el mes 19; el colapso del enunciado (en el mes 13) es un escenario impuesto, con 1,569 usuarios al mes 12.

**Análisis:** La estructura de refuerzo multiplica a los usuarios en 9.8 veces en 24 meses. En el escenario de colapso, el churn de 0.18 supera la tasa de referidos (0.15), el crecimiento neto es negativo y la trayectoria cambia de exponencial creciente a exponencial decreciente: pasa de 1,569 usuarios (mes 12) a 1,089 (mes 24), una pérdida de 30.6 % en 12 meses.


      Recomendación: invertir en capacidad (escalado automático) antes de llegar a 3,000 usuarios; mantener kc por debajo de ka es la condición para que el bucle R siga dominando.


**Supuestos:**
- "A partir del mes 13" se interpreta como t ≥ 12 (el mes 13 comienza en t = 12), por lo que U(12) no cambia entre escenarios.

## Problema 2. Ajuste de capacidad de servidores en la nube

- **1. Diagrama de Forrester y curva de convergencia:** Ver diagrama y gráfica: un nivel (S) con un flujo de entrada gobernado por la brecha; bucle de balance (B) que converge asintóticamente a la meta M.
- **2. Día en que se alcanza al menos 90 % de la capacidad:** Con Euler (Δt = 0.5): día 8.0 (S = 90.55 servidores). Con la solución continua: 8.32 días.
- **3. What-If: τ = 1.5 días:** Se alcanza el 90 % el día 3.0 (continuo: 3.12 d). Ahorro: 5.0 días (62.5 % menos tiempo).

**Análisis:** El sistema es de primer orden: la velocidad de aprovisionamiento es máxima al inicio (20.0 servidores/día con τ = 4) y decae al cerrarse la brecha. Al día 20 la base alcanza 99.62 servidores y la versión con IaC 100.00.


      Reducir τ de 4 a 1.5 días multiplica por 2.67 la velocidad inicial de aprovisionamiento (53.3 servidores/día). Con Euler y Δt = 0.5, la convergencia con τ = 1.5 es estable porque Δt/τ = 0.33 < 1; con un Δt ≥ τ el método oscilaría.


**Supuestos:**
- El día de cruce del 90 % se lee como el primer instante de la grilla de Euler en que S ≥ 90; se informa también el valor continuo.

## Problema 3. Acumulación de tickets en una mesa de ayuda TI

- **1. ¿Estable o colapsa?:** La llegada (45/día) supera la capacidad (40/día): el sistema colapsa. La cola crece 5 tickets/día: de 30 a 115 tickets al día 15.
- **2. Espera promedio al día 15:** Espera = 115 / 40 = 2.875 días (≈ 23.0 horas laborales). Es creciente: no existe estado estacionario.
- **3. What-If: chatbot que resuelve el 25 %:** Llegada efectiva = 33.75 tickets/día < capacidad 40: el sistema es estable. Pendientes al día 15: 33.75; espera 1.00 día. Los 5 analistas son suficientes (utilización 84.4 %); el backlog inicial de 30 se absorbe en el primer día.

**Análisis:** Sin chatbot, la utilización teórica es 112.5 %: cualquier utilización mayor a 100 % genera una cola que crece linealmente sin tope. Con el chatbot, la utilización baja a 84.4 %, queda un margen de 6.25 tickets/día y la espera se mantiene en 1 día (tiempo de un ciclo de resolución).


      Recomendación: con la demanda base se necesitan al menos 6 analistas para estabilizar el sistema, o bien desviar al menos 11.1 % de las llegadas al chatbot.


**Supuestos:**
- En el paso discreto, la resolución min(TP/Δt, A·P) vacía por completo la cola cuando ésta es menor a la capacidad, por eso con el chatbot los pendientes se estabilizan en las llegadas de un día (33.75).

## Problema 4. Difusión de una aplicación móvil fintech (modelo de Bass)

- **1. Bucles acoplados:** Bucle de refuerzo (R): más adoptantes → más boca a boca → más adopciones. Bucle de balance (B): más adopciones → menos potenciales → menos adopciones. La alternancia de dominancia R→B genera la curva en S.
- **2. Mes del pico de nuevas adopciones:** Pico en el mes 8 con 987.6 adopciones/mes (Ad = 4,768, 47.2 % del mercado). Es consistente con el punto de inflexión de la sigmoide.
- **3. What-If: ¿p = 0.04 o q = 0.50?:** Adoptantes al mes 12: base 8,281 · p = 0.04 → 9,394 (+1,113) · q = 0.50 → 9,748 (+1,467). Mayor impacto: mejorar la recomendación (q = 0.50). Picos: p → mes 6 (1,096/mes), q → mes 7 (1,350/mes).

**Análisis:** Duplicar p adelanta el pico (mes 6 frente a 8) pero su efecto es más débil porque la publicidad actúa sobre una base de potenciales que se agota. Aumentar q actúa sobre el bucle de refuerzo: eleva el pico a 1,350 adopciones/mes y llega al 96.5 % del mercado en 12 meses (frente a 93.0 % con p = 0.04 y 82.0 % en la base).


      Recomendación: priorizar la experiencia de usuario y los incentivos de recomendación (q); la publicidad (p) sirve para sembrar la base inicial, pero el crecimiento sostenido lo da el boca a boca.


**Supuestos:**
- El pico se toma como el máximo de la Adopción(t) calculada en la grilla mensual (valor del flujo evaluado en cada mes).
- «Impacto en los primeros 12 meses» = adoptantes acumulados al mes 12.

## Problema 5. Acumulación y amortización de deuda técnica en software

- **1. ¿Crecimiento controlado o explosivo?:** La amortización máxima es f·C = 15.0 h/sprint (con D → 0) y nunca supera a la generación G = 18: la deuda crece sin tope. Pasa de 40 h a 200.7 h; la eficiencia cae de 83.3 % a 49.9 %, y en el último sprint la deuda aún crece 10.51 h/sprint.
- **2. Deuda al sprint 20:** D(20) = 200.73 horas (5.02 veces la deuda inicial).
- **3. What-If: f mínimo para bajar de 10 h:** Con paso de 0.1 %, el mínimo es f = 22.5 % de la capacidad (deuda < 10 h en algún sprint ≤ 19, es decir, antes del sprint 20). Si basta con que D(20) < 10, f = 22.4 %. Con f = 22.5 %: D(20) = 4.10 h, mínimo 4.10 h.

**Análisis:** El sistema tiene dos fuerzas: un bucle de balance (amortizar reduce la deuda) y un bucle de refuerzo que lo debilita (más deuda → menor eficiencia de refactorización → menos amortización). Con f = 15 % la amortización inicial es 12.50 h/sprint < G = 18, por lo que el refuerzo gana y la deuda se acelera hacia 201 h.


      La política mínima para revertir la tendencia es que f·C supere a G con eficiencia inicial (f·C/(1+0.005·40) > 18 → f > 21.6 %). Con 22.5 % la deuda baja de 40 a 4.1 h. Recomendación: reservar cerca de un cuarto de la capacidad del sprint para refactorizar mientras la deuda es alta, y reducir el porcentaje cuando se estabilice.


**Supuestos:**
- «f = 15» se interpreta como 15 % de la capacidad base C = 100 h/sprint (15 h/sprint).
- «Antes del sprint 20»: se exige D < 10 h en algún sprint t ≤ 19 (también se informa el mínimo si basta D(20) < 10).

## Problema 6. Propagación de ransomware en una red corporativa (modelo SIR)

- **1. Diagrama de Forrester:** Tres niveles en cadena S → I → R con dos flujos (Infección y Recuperación). Infección forma el bucle de refuerzo (más infectados → más contagio) y Recuperación el de balance.
- **2. Pico de infectados:** Máximo simultáneo: 172.3 PCs (34.5 % de la red) a las 10.5 h. R₀ = β/γ = 3.20.
- **3. What-If: β = 0.35 (VLAN + Zero Trust):** Pico: 25.1 PCs a las 24.0 h (aún creciente al cierre de las 24 h, R₀ = 1.40) frente a 172.3 en la base (85.4 % menos). Equipos sanos (S) a las 24 h: 390.0 contra 22.2 en la base (+367.8).

**Análisis:** Con β = 0.80 la epidemia es explosiva (R₀ = 3.2): 172 equipos comprometidos a la vez y solo 22 PCs sin infectar al final. Con la segmentación (R₀ = 1.4) la propagación se enlentece: a las 24 h todavía hay 25 infectados y 390 equipos sanos, es decir 78 % de la red. La reducción de β es la palanca con mayor efecto; aumentar γ (detección y aislamiento más rápidos) actúa sobre el otro bucle.


      Nota: al cierre de las 24 h el escenario segmentado todavía no llega a su pico; conviene ampliar el horizonte (T) para ver el punto máximo y el posterior descenso.


**Supuestos:**
- N = S(0) + I(0) + R(0) = 500 PCs constante.

## Problema 7. Fatiga cognitiva y rotación de analistas en un SOC híbrido humano-IA

- **1. Diagrama causal (espiral de desgaste):** Más alertas por analista → más fatiga (+) → más renuncias (+) → menos analistas (−) → más alertas por analista (+). Con dos enlaces negativos en el ciclo, el efecto neto es positivo: es un bucle de refuerzo (R) de deterioro (burnout).
- **2. Estado a los 60 días (base):** Analistas: 10.38 (de 12); fatiga cognitiva: 38.47 / 100. Carga final: 57.8 alertas/analista (capacidad saludable 40).
- **3. What-If: 420 alertas/día:** Carga inicial 35.0 < 40: el incremento de fatiga es 0 y la fatiga cae a 0.04 (de 20); los analistas aumentan a 17.01 (las contrataciones superan a las renuncias). El subsistema social se estabiliza.

**Análisis:** Con 600 alertas/día la carga (50/analista) excede en 10 la capacidad saludable, así que la fatiga se estanca en ~38 puntos y la dotación cae a 10.4; cada salida eleva la carga de los que quedan (58 alertas/analista). La contratación de 0.1 personas/día no alcanza a compensar.


      Filtrar falsos positivos (−30 % de alertas) pone la carga en 35 alertas/analista, por debajo de 40: la fatiga decae exponencialmente a ~0 y la dotación crece a 17.0. La intervención técnica sobre la IA es más efectiva que la sola contratación para cortar el bucle R.


**Supuestos:**
- La fatiga se acota al rango [0, 100] (escala del enunciado); en este modelo nunca llega al tope.

## Problema 8. Dinámica de un proyecto de software y efecto Brooks

- **1. Avance del proyecto (base):** Las 1,000 tareas se completan en la semana 16 (≈ 15.7 con interpolación). Velocidad: de 48.0 puntos/sem (semana 0) a 72.7 (semana 14). A la semana 10 quedan 408 puntos.
- **2. What-If (Efecto Brooks): +8 Juniors en la semana 5:** Velocidad semanal: 61.1 → 77.1 puntos/sem; la productividad por Senior cae de 9.16 a 6.32 (−31.0 %). El proyecto termina en la semana 13 (≈ 12.4) frente a la semana 16 de la base: termina antes (3 semanas).

**Análisis:** El efecto Brooks aparece con claridad en la productividad per cápita: cada Senior pasa de 9.16 a 6.32 puntos/semana porque ahora capacita a 1.8 Juniors por Senior. Sin embargo, con los parámetros del enunciado el aporte directo de los Juniors adicionales (32 puntos/sem) supera la pérdida de los Seniors, por lo que el avance total sube de 61.1 a 77.1 puntos/semana y el proyecto termina antes (semana 13 frente a 16).


      Si la pérdida por capacitación subiera a ≈ 15.50 puntos/semana por cada Junior (en lugar de 2), contratar de golpe dejaría de acelerar el proyecto. Recomendación: contratar temprano y de forma escalonada; la contratación tardía y masiva afecta más porque los Juniors no alcanzan a madurar antes de la entrega.


**Supuestos:**
- La contratación se aplica al inicio de la semana 5 (J += 8 antes de calcular el Avance de esa semana).
- El Avance se limita a las tareas restantes (Tk/Δt). «Semana de término» es la primera t con Tk = 0, y se informa además la interpolación.
- Maduración: los Juniors pasan a Seniors a razón J/τap por semana.

## Problema 9. Crecimiento de datos y costos de almacenamiento en un Data Lake

- **1. Evolución y costo acumulado al mes 24:** A(24) = 148.68 TB (desde 50); costo mensual en el mes 24: USD 3,419.54; costo acumulado (meses 1–24): USD 55,806.70.
- **2. Mes en que el costo supera USD 3,000/mes:** Mes 20 (costo USD 3,037.20; equivale a A > 130.4 TB).
- **3. What-If: Parquet −35 % y depuración 20 %:** A(24) = 63.50 TB; costo acumulado USD 27,013.87. Ahorro en 24 meses: USD 28,792.83 (51.6 %). El costo mensual nunca supera el presupuesto de USD 3,000 (máximo USD 1,460.41).

**Análisis:** Aunque el 12 % mensual de depuración actúa como bucle de balance, la ingesta crece de forma lineal, así que el nivel de equilibrio se desplaza hacia arriba (≈ ingesta/pur): el almacenamiento no se estabiliza y el costo cruza el presupuesto en el mes 20. Combinar compresión y una política más agresiva reduce simultáneamente la entrada y el stock: el almacenamiento queda en 63.5 TB y el costo mensual final es USD 1,460.


      Recomendación: adoptar formato columnar comprimido y políticas de ciclo de vida (archivado en capas frías), con el ahorro de aproximadamente USD 28,793 en 24 meses.


**Supuestos:**
- «Se depura cada mes el 12» se interpreta como 12 % del volumen almacenado (0.12·A).
- El costo del mes m se calcula sobre el volumen al cierre del mes (A en t = m). El costo acumulado suma los meses 1 a 24.

## Problema 10. Cadena de suministro de hardware y oscilaciones (efecto látigo)

- **1. Niveles acoplados (Inventario y Pedidos en Tránsito):** Dos niveles encadenados: las Órdenes alimentan PT, la Recepción (PT/τL) lo vacía y alimenta I, y las Ventas lo vacían. Ver gráficas de ambos niveles; el retardo τL es el origen de la oscilación.
- **2. Mínimo del inventario y sobreabastecimiento (base):** Mínimo: 356.96 laptops en la semana 7.0. Máximo posterior (overshoot): 402.80 en la semana 18.0 (2.80 sobre el deseado de 400). Inventario final: 399.83.
- **3. What-If: τI = 1 semana:** Mínimo 365.55 (sem 6.0) y máximo 419.04 (sem 10.5): overshoot de 19.04 laptops (vs 2.80 en la base) y oscilaciones que tardan más en apagarse. Pedidos máximos: 164.5/sem frente a 140.8. Con la regla que incorpora el pipeline: mínimo 375.63, máximo 402.44 (overshoot 2.44): oscilación amortiguada.

**Análisis:** Fenómeno: con τI = 1 el gestor corrige casi todo el faltante en una semana, pero ignora que ya hay mercadería en camino (retardo τL = 2). Los pedidos duplican la corrección y la mercadería llega cuando el faltante ya pasó, lo que produce sobreabastecimiento y nuevas correcciones: es el efecto látigo. Entre las semanas 20 y 30 el inventario todavía fluctúa 7.87 laptops con τI = 1 (frente a 2.46 en la base).


      Regla propuesta: Órdenes = D + (Ides − I)/τI + (D·τL − PT)/τP, donde D·τL es el pipeline deseado. Al descontar lo que ya está en camino, el pedido compensa solo el faltante real. Con τP = τL = 2 el overshoot baja de 19.0 a 2.4 laptops y el sistema se estabiliza en el nuevo punto de equilibrio (I = 400, PT = D·τL = 260).


**Supuestos:**
- El escalón de demanda ocurre en t = 4 (D = 130 desde la semana 4; D = 100 de la semana 0 a 3.5).
- Mínimo/overshoot se buscan después de la semana del escalón. La «regla con pedidos en tránsito» es una propuesta: Órdenes += (D·τL − PT)/τP, con τP = 2.

