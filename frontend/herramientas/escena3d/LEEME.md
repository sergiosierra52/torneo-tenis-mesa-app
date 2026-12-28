# Escena 3D de las mesas

De aquí salen las imágenes `src/assets/mesa-*.webp` y `coliseo.webp`. La app no carga este código, solo las imágenes ya hechas.

1. En esta carpeta: `node servidor.mjs` y abrir http://localhost:4997
2. En la consola del navegador:
   - Los jugadores, una hoja por pareja (h = hombre, m = mujer; primero el de naranja):
     `for (const [k,f] of [['hh',[0,0]],['hm',[0,1]],['mh',[1,0]],['mm',[1,1]]]) { FIG=f; await hoja('salon',400,460,6,6,`mesa-juego-${k}.webp`,.76); await hoja('lado',760,340,4,9,`mesa-lado-${k}.webp`,.8); }`
   - `await sola('salon',400,460,'mesa-libre.webp',.85)`
   - `await coliseo(2000,747,2,'coliseo.webp',.84)`
3. Copiar los archivos `out_*.webp` a `src/assets/`, sin el prefijo `out_`.

Los colores de ropa, piel y pelo están en `main()` del shader; el movimiento, en `GOLPE`.


Los materiales son PBR y procedurales (sin archivos de textura): `altura()` da el relieve de cada material, y en `main()` están su color, rugosidad (`ro_`) y metal (`met`). `entorno()` es la luz del coliseo que se refleja en ellos.


Los personajes son estilo anime: la forma está en `persona()` (`F` = mujer), la cara se pinta en `main()` y el contorno sale del recorrido del rayo (`bt`).
