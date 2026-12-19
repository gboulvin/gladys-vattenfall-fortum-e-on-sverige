# Vattenfall

Precios spot de la electricidad en Suecia (Vattenfall, Fortum, E.ON Sverige y otros contratos spot).

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Vattenfall** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y elija su **zona de precios** (SE1 Luleå, SE2 Sundsvall, SE3 Estocolmo, SE4 Malmö: figura en su factura), la **moneda** (SEK o EUR) y el intervalo de actualización. Los precios proceden de los datos públicos Nord Pool del día siguiente publicados por elprisetjustnu.se: sin cuenta ni clave de API. El botón **Probar el proveedor de precios** comprueba la conexión. El servicio funciona solo en línea y cubre Suecia.

## Dispositivos

El dispositivo **Precio spot** tiene cuatro sensores: precio actual, media, precio más bajo y más alto del día, en SEK/kWh (o EUR/kWh). Son precios spot brutos, sin el margen de su proveedor, impuestos ni peaje de red. Añada el dispositivo desde la pestaña Descubrimiento.

## Escenas y paneles

**Disparadores**: _Precio spot modificado_ (cada nuevo periodo de 15 minutos o una hora, variables `price` y `average`) y _Comienza el periodo más barato del día_, ambos filtrables por zona.

**Acciones**: _Actualizar precios spot_ (salidas `price`, `average_price`, `is_cheap`) y _Encontrar el periodo más barato_ (duración en horas; salidas `found`, `start`, `starts_in_minutes`, `average_price`), para poner en marcha un lavavajillas o la carga del coche en el mejor momento.

**Widget**: _Precios spot_ muestra el precio actual en directo, su nivel (barato, normal, caro), la media del día, los periodos más barato y más caro, y un botón de actualización.

## Uso

Use el dispositivo en paneles, gráficos y escenas, por ejemplo «cuando empiece el periodo más barato, encender el termo».

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-vattenfall-fortum-e-on-sverige/issues).
