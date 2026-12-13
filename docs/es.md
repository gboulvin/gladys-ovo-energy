# OVO Energy

OVO Energy (Reino Unido): consumo y costes diarios de electricidad y gas.

## Instalación

En Gladys, abre **Integraciones** y la tienda de integraciones externas. Busca **OVO Energy** y pulsa **Instalar**. Espera a que arranque el contenedor.

## Configuración

Abre la pestaña **Configuración** e indica tu **usuario** (correo) y **contraseña** de OVO Energy (los de my.ovoenergy.com). El número de cuenta es opcional: déjalo vacío para usar la primera cuenta de tu acceso. **Probar la conexión** lo comprueba. El intervalo de actualización es de 30 minutos por defecto. Solo los clientes de OVO Energy en el Reino Unido (país GB) pueden usarla; funciona a través de la nube de OVO.

## Uso

Se descubren dos dispositivos: **OVO electricity** y **OVO gas**. Cada uno tiene el último consumo diario (kWh) y el coste diario (£). OVO publica las cifras con uno o dos días de retraso: los valores son los del último día disponible.

## Escenas y paneles

- Disparador **Nuevos datos de consumo**: se dispara cuando OVO publica una nueva lectura diaria (filtro por energía; variables: fuel, consumption, cost, date). No se dispara con la primera lectura tras un reinicio.
- Acción de escena **Actualizar consumo OVO**: lee OVO ahora; salidas: kWh y coste de electricidad y gas, y si llegaron datos.
- Widget **Consumo OVO**: mosaicos de consumo y coste de ambas energías y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abre una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-ovo-energy/issues). Esta integración no está afiliada a OVO Energy.
