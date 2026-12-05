// Datos de la app: recetas del plan, variaciones armadas con la tabla de equivalentes,
// grupos de intercambio y conversiones para el súper.
// Formato de ingrediente: "cantidad unidad nombre@pasillo"
//   ~cantidad  = verdura "al gusto"; la cantidad solo se usa para estimar el súper
//   0 -        = de la alacena, sin cantidad (sal, canela, aerosol…)
// Pasillos: V verduras · F frutas · P carnes, pescado y huevo · L lácteos · C tortillas, pan y cereales
//           G leguminosas · A grasas y semillas · D alacena · O otros

export const TIEMPOS = ['des', 'alm', 'com', 'col', 'cen'];
export const TNAME = { des: 'Desayuno', alm: 'Almuerzo', com: 'Comida', col: 'Colación', cen: 'Cena' };
export const ADULT_T = ['des', 'com', 'col', 'cen'];
export const KID_T = ['des', 'alm', 'com', 'col', 'cen'];

export const AISLE = { V: 'Verduras', F: 'Frutas', P: 'Carnes, pescado y huevo', L: 'Lácteos', C: 'Tortillas, pan y cereales', G: 'Leguminosas', A: 'Grasas y semillas', O: 'Otros', D: 'Alacena' };
export const ORDER = ['V', 'F', 'P', 'L', 'C', 'G', 'A', 'D', 'O'];

// id | nombre | tiempos | origen (plan / var) | alterno del niño | nota
// a: porción de adulto · n: porción del niño (vacía = ver "alterno" o la mitad)
const R = [
  // ---------- Del plan ----------
  { id: 'hotcake', name: 'Hot cake de avena', t: ['des', 'alm'], src: 'plan', opt: 1,
    note: 'Licuar huevos, avena y plátano; cocinar con aceite en aerosol.',
    a: '2 pz huevo@P;60 g avena@C;1 pz plátano@F;50 g queso cottage@L;15 g crema de cacahuate sin azúcar@A;0 - splenda@D;0 - canela@D;0 - esencia de vainilla@D;0 - aceite en aerosol@D',
    n: '2 pz huevo@P;40 g avena@C;1 pz plátano@F;15 g crema de cacahuate sin azúcar@A;0 - canela@D;0 - esencia de vainilla@D;0 - aceite en aerosol@D' },
  { id: 'huevos', name: 'Huevos revueltos a la mexicana', t: ['des', 'alm'], src: 'plan', opt: 2,
    note: 'Fruta: 250 g de papaya o de piña.',
    a: '3 pz huevo@P;~1 pz jitomate@V;~0.25 pz cebolla@V;~1 pz chile serrano@V;3 pz tortilla de maíz@C;250 g piña@F;15 pz almendras@A;0 - aceite en aerosol@D',
    n: '2 pz huevo@P;~0.5 pz jitomate@V;~0.15 pz cebolla@V;2 paq Salmas Sanísimo@C;250 g piña@F;15 pz almendras@A;0 - aceite en aerosol@D' },
  { id: 'des-nino', name: 'Leche con avena y fresas', t: ['des'], src: 'plan', kidOnly: true,
    note: 'Desayuno fijo del niño. Avena o Corn Flakes.',
    a: '', n: '250 ml leche LALA 100 proteína@L;50 g avena@C;150 g fresas@F;10 g miel@D' },
  { id: 'fajitas', name: 'Fajitas de pollo', t: ['com'], src: 'plan', opt: 1,
    note: 'Pimiento, cebolla y champiñones al gusto.',
    a: '200 g pechuga de pollo@P;~0.5 pz pimiento morrón@V;~0.25 pz cebolla@V;~60 g champiñones@V;3 pz tortilla de maíz@C;30 g queso mozzarella@L;0 - aceite en aerosol@D',
    n: '100 g pechuga de pollo@P;~0.33 pz pimiento morrón@V;~0.15 pz cebolla@V;~40 g champiñones@V;2 pz tortilla de maíz@C;30 g queso mozzarella@L;0 - aceite en aerosol@D' },
  { id: 'pescado', name: 'Pescado blanco a la plancha con calabazas', t: ['com'], src: 'plan', opt: 2,
    note: '1 taza de calabazas a la mexicana. Adulto con arroz, niño con papa.',
    a: '250 g pescado blanco@P;~1.5 pz calabacita@V;~0.5 pz jitomate@V;~0.15 pz cebolla@V;150 g arroz cocido@C;50 g aguacate@A;~1 pz limón@F;0 - aceite en aerosol@D',
    n: '120 g pescado blanco@P;~1.5 pz calabacita@V;~0.5 pz jitomate@V;~0.15 pz cebolla@V;120 g papa cocida@C;50 g aguacate@A;~1 pz limón@F;0 - aceite en aerosol@D' },
  { id: 'bowl', name: 'Bowl de yogurt griego', t: ['col'], src: 'plan', opt: 1,
    note: 'Fresas o 100 g de blueberries.',
    a: '200 g yogurt griego natural@L;30 g granola Gran Vita sin azúcar@C;150 g fresas@F;15 pz almendras@A',
    n: '150 g yogurt griego natural@L;30 g granola Gran Vita sin azúcar@C;150 g fresas@F;10 pz almendras@A' },
  { id: 'shake', name: 'Shake de proteína', t: ['col'], src: 'plan', opt: 2, nAlt: 'bowl',
    note: 'El plan del niño no tiene shake: ese día come su bowl de yogurt.',
    a: '1 scoop proteína whey/ISO@P;200 ml leche de almendras sin azúcar@L;40 g avena@C;150 g fresas@F;15 pz almendras@A', n: '' },
  { id: 'tacos-asada', name: 'Tacos de asada con nopales', t: ['cen'], src: 'plan', opt: 1,
    note: 'Res bola o centro. Nopales al gusto.',
    a: '200 g res magra (bola o centro)@P;2 pz tortilla de maíz@C;50 g aguacate@A;~2 pz nopal@V',
    n: '100 g res magra (bola o centro)@P;2 pz tortilla de maíz@C;~2 pz nopal@V' },
  { id: 'sandwich', name: 'Sándwich de pollo', t: ['cen'], src: 'plan', opt: 2,
    note: 'Lechuga, jitomate, cebolla y espinacas al gusto.',
    a: '200 g pechuga de pollo@P;2 reb pan Doble Cero Bimbo@C;50 g aguacate@A;~0.1 pz lechuga@V;~0.5 pz jitomate@V;~0.1 pz cebolla@V;~20 g espinaca@V',
    n: '100 g pechuga de pollo@P;2 reb pan Doble Cero Bimbo@C;~0.1 pz lechuga@V;~0.5 pz jitomate@V;~20 g espinaca@V;0 - mostaza@D' },

  // ---------- Variaciones (mismas porciones, cambiadas con la tabla de equivalentes) ----------
  { id: 'v-omelette', name: 'Omelette con panela y espinaca', t: ['des', 'alm'], src: 'var', of: 'huevos',
    note: 'Un huevo cambiado por 40 g de panela; la fruta por 300 g de fresas.',
    a: '2 pz huevo@P;40 g queso panela@L;~30 g espinaca@V;3 pz tortilla de maíz@C;300 g fresas@F;15 pz almendras@A;0 - aceite en aerosol@D',
    n: '1 pz huevo@P;40 g queso panela@L;~20 g espinaca@V;2 paq Salmas Sanísimo@C;300 g fresas@F;15 pz almendras@A;0 - aceite en aerosol@D' },
  { id: 'v-huevo-nopal', name: 'Tacos de huevo con nopales y melón', t: ['des', 'alm'], src: 'var', of: 'huevos',
    note: 'La fruta cambia por 360 g de melón.',
    a: '3 pz huevo@P;~2 pz nopal@V;~0.25 pz cebolla@V;3 pz tortilla de maíz@C;360 g melón@F;15 pz almendras@A;0 - aceite en aerosol@D',
    n: '2 pz huevo@P;~1 pz nopal@V;2 pz tortilla de maíz@C;360 g melón@F;15 pz almendras@A;0 - aceite en aerosol@D' },
  { id: 'v-tacos-pescado', name: 'Tacos de pescado con repollo', t: ['com'], src: 'var', of: 'pescado',
    note: 'El arroz cambia por tortillas (50 g de arroz = 1 tortilla).',
    a: '250 g pescado blanco@P;3 pz tortilla de maíz@C;50 g aguacate@A;~60 g repollo@V;~0.5 pz jitomate@V;~1 pz limón@F;0 - aceite en aerosol@D',
    n: '120 g pescado blanco@P;2 pz tortilla de maíz@C;50 g aguacate@A;~40 g repollo@V;~1 pz limón@F;0 - aceite en aerosol@D' },
  { id: 'v-pollo-arroz', name: 'Pollo a la plancha con arroz, brócoli y queso', t: ['com'], src: 'var', of: 'fajitas',
    note: '1 tortilla = 50 g de arroz cocido.',
    a: '200 g pechuga de pollo@P;150 g arroz cocido@C;30 g queso mozzarella@L;~100 g brócoli@V;~1 pz zanahoria@V;0 - aceite en aerosol@D',
    n: '100 g pechuga de pollo@P;100 g arroz cocido@C;30 g queso mozzarella@L;~70 g brócoli@V;~0.5 pz zanahoria@V;0 - aceite en aerosol@D' },
  { id: 'v-bistec-papa', name: 'Bistec con papa y ensalada', t: ['com'], src: 'var', of: 'pescado',
    note: '120 g de pescado = 100 g de res; 50 g de arroz = 60 g de papa.',
    a: '200 g res magra (bola o centro)@P;180 g papa cocida@C;50 g aguacate@A;~0.15 pz lechuga@V;~0.5 pz jitomate@V;~0.5 pz pepino@V;~1 pz limón@F',
    n: '100 g res magra (bola o centro)@P;120 g papa cocida@C;50 g aguacate@A;~0.1 pz lechuga@V;~0.5 pz pepino@V;~1 pz limón@F' },
  { id: 'v-atun', name: 'Ensalada de atún con tostadas', t: ['com'], src: 'var', of: 'pescado',
    note: '120 g de pescado = 1 lata de atún; 50 g de arroz = 1½ tostadas.',
    a: '2 pz atún en agua (lata)@P;4.5 pz tostada Sanísimo@C;50 g aguacate@A;~1 pz jitomate@V;~0.5 pz pepino@V;~0.15 pz cebolla@V;~1 pz limón@F',
    n: '1 pz atún en agua (lata)@P;3 pz tostada Sanísimo@C;50 g aguacate@A;~0.5 pz jitomate@V;~0.5 pz pepino@V;~1 pz limón@F' },
  { id: 'v-tostadas-tinga', name: 'Tostadas de tinga de pollo', t: ['cen'], src: 'var', of: 'tacos-asada',
    note: '100 g de res = 100 g de pollo; 1 tortilla = 1½ tostadas.',
    a: '200 g pechuga de pollo@P;3 pz tostada Sanísimo@C;50 g aguacate@A;~1 pz jitomate@V;~0.25 pz cebolla@V;~0.1 pz lechuga@V;0 - chiles chipotles en lata@D',
    n: '100 g pechuga de pollo@P;3 pz tostada Sanísimo@C;~0.5 pz jitomate@V;~0.1 pz lechuga@V;0 - chiles chipotles en lata@D' },
  { id: 'v-wrap-pescado', name: 'Tacos de pescado en tortilla de nopal', t: ['cen'], src: 'var', of: 'tacos-asada',
    note: '100 g de res = 120 g de pescado; 1 tortilla de maíz = 2 de nopal.',
    a: '240 g pescado blanco@P;4 pz tortilla de nopal@C;50 g aguacate@A;~40 g repollo@V;~1 pz limón@F;0 - aceite en aerosol@D',
    n: '120 g pescado blanco@P;4 pz tortilla de nopal@C;~30 g repollo@V;~1 pz limón@F;0 - aceite en aerosol@D' },
  { id: 'v-claras', name: 'Claras a la mexicana con tortillas', t: ['cen'], src: 'var', of: 'tacos-asada',
    note: '100 g de res = 200 g de claras.',
    a: '400 g claras de huevo@P;2 pz tortilla de maíz@C;50 g aguacate@A;~1 pz jitomate@V;~0.25 pz cebolla@V;~1 pz chile serrano@V;0 - aceite en aerosol@D',
    n: '200 g claras de huevo@P;2 pz tortilla de maíz@C;~0.5 pz jitomate@V;~0.15 pz cebolla@V;0 - aceite en aerosol@D' },
  { id: 'v-yogurt-mango', name: 'Yogurt con mango y nuez', t: ['col'], src: 'var', of: 'bowl',
    note: '150 g de fresas = 100 g de mango; 10 almendras = 6 mitades de nuez.',
    a: '200 g yogurt griego natural@L;30 g granola Gran Vita sin azúcar@C;100 g mango@F;9 pz nuez (mitades)@A',
    n: '150 g yogurt griego natural@L;30 g granola Gran Vita sin azúcar@C;100 g mango@F;6 pz nuez (mitades)@A' },
  { id: 'v-cottage', name: 'Cottage con arándanos y crema de cacahuate', t: ['col'], src: 'var', of: 'bowl',
    note: '200 g de yogurt griego = 180 g de cottage; 10 almendras = 15 g de crema de cacahuate.',
    a: '180 g queso cottage@L;30 g granola Gran Vita sin azúcar@C;100 g arándanos o zarzamoras@F;22 g crema de cacahuate sin azúcar@A',
    n: '135 g queso cottage@L;30 g granola Gran Vita sin azúcar@C;100 g arándanos o zarzamoras@F;15 g crema de cacahuate sin azúcar@A' },

  // ---------- Más variaciones (cada una conserva los equivalentes de su opción del plan) ----------
  // Desayuno de adultos / almuerzo del niño
  { id: 'v-hc-mango', name: 'Hot cake de avena con mango', t: ['des', 'alm'], src: 'var', of: 'hotcake',
    note: '1 plátano = 200 g de mango.',
    a: '2 pz huevo@P;60 g avena@C;200 g mango@F;50 g queso cottage@L;15 g crema de cacahuate sin azúcar@A;0 - canela@D;0 - esencia de vainilla@D;0 - aceite en aerosol@D',
    n: '2 pz huevo@P;40 g avena@C;200 g mango@F;15 g crema de cacahuate sin azúcar@A;0 - canela@D;0 - aceite en aerosol@D' },
  { id: 'v-hc-choco', name: 'Hot cake de avena con fresas y chocolate amargo', t: ['des', 'alm'], src: 'var', of: 'hotcake',
    note: '1 plátano = 300 g de fresas; 15 g de crema de cacahuate = 18 g de chocolate amargo.',
    a: '2 pz huevo@P;60 g avena@C;300 g fresas@F;50 g queso cottage@L;18 g chocolate amargo sin azúcar@A;0 - splenda@D;0 - aceite en aerosol@D',
    n: '2 pz huevo@P;40 g avena@C;300 g fresas@F;18 g chocolate amargo sin azúcar@A;0 - aceite en aerosol@D' },
  { id: 'v-huevos-papa', name: 'Huevos a la mexicana con papa', t: ['des', 'alm'], src: 'var', of: 'huevos',
    note: '1 tortilla = 60 g de papa cocida.',
    a: '3 pz huevo@P;180 g papa cocida@C;~1 pz jitomate@V;~0.25 pz cebolla@V;~1 pz chile serrano@V;250 g piña@F;15 pz almendras@A;0 - aceite en aerosol@D',
    n: '2 pz huevo@P;120 g papa cocida@C;~0.5 pz jitomate@V;~0.15 pz cebolla@V;250 g piña@F;15 pz almendras@A;0 - aceite en aerosol@D' },
  { id: 'v-sandwich-huevo', name: 'Sándwich de huevo y panela con uvas', t: ['des', 'alm'], src: 'var', of: 'huevos',
    note: '1 huevo = 40 g de panela; 1 tortilla = 1 rebanada de pan integral; la fruta, 160 g de uvas.',
    a: '2 pz huevo@P;40 g queso panela@L;3 reb pan integral@C;~0.5 pz jitomate@V;~20 g espinaca@V;160 g uvas@F;15 pz almendras@A;0 - aceite en aerosol@D',
    n: '1 pz huevo@P;40 g queso panela@L;2 reb pan integral@C;~20 g espinaca@V;160 g uvas@F;15 pz almendras@A;0 - aceite en aerosol@D' },
  { id: 'v-tostadas-requeson', name: 'Tostadas de requesón y huevo', t: ['des', 'alm'], src: 'var', of: 'huevos',
    note: '1 huevo = 60 g de requesón; 1 tortilla = 1½ tostadas.',
    a: '2 pz huevo@P;60 g requesón@L;4.5 pz tostada Sanísimo@C;~0.5 pz jitomate@V;~0.15 pz cebolla@V;250 g piña@F;15 pz almendras@A;0 - aceite en aerosol@D',
    n: '1 pz huevo@P;60 g requesón@L;3 pz tostada Sanísimo@C;~0.5 pz jitomate@V;250 g piña@F;15 pz almendras@A;0 - aceite en aerosol@D' },

  // Comida
  { id: 'v-pasta-pollo', name: 'Pasta con pollo y verduras', t: ['com'], src: 'var', of: 'fajitas',
    note: '1 tortilla = 50 g de pasta cocida.',
    a: '200 g pechuga de pollo@P;150 g pasta cocida@C;30 g queso mozzarella@L;~90 g brócoli@V;~1 pz calabacita@V;~1 pz jitomate@V;0 - ajo en polvo@D;0 - aceite en aerosol@D',
    n: '100 g pechuga de pollo@P;100 g pasta cocida@C;30 g queso mozzarella@L;~60 g brócoli@V;~0.5 pz calabacita@V;~0.5 pz jitomate@V;0 - ajo en polvo@D;0 - aceite en aerosol@D' },
  { id: 'v-tacos-pollo-nopal', name: 'Tacos de pollo al pastor en tortilla de nopal', t: ['com'], src: 'var', of: 'fajitas',
    note: '1 tortilla de maíz = 2 de nopal. Pollo adobado con chile y especias, sin aceite.',
    a: '200 g pechuga de pollo@P;6 pz tortilla de nopal@C;30 g queso mozzarella@L;~0.25 pz cebolla@V;0 - chile guajillo en polvo@D;0 - aceite en aerosol@D',
    n: '100 g pechuga de pollo@P;4 pz tortilla de nopal@C;30 g queso mozzarella@L;~0.15 pz cebolla@V;0 - aceite en aerosol@D' },
  { id: 'v-res-arroz', name: 'Res a la mexicana con arroz', t: ['com'], src: 'var', of: 'pescado',
    note: '120 g de pescado = 100 g de res; 60 g de papa = 50 g de arroz.',
    a: '210 g res magra (bola o centro)@P;150 g arroz cocido@C;50 g aguacate@A;~1 pz jitomate@V;~0.25 pz cebolla@V;~1 pz chile serrano@V;~1 pz calabacita@V;0 - aceite en aerosol@D',
    n: '100 g res magra (bola o centro)@P;100 g arroz cocido@C;50 g aguacate@A;~0.5 pz jitomate@V;~0.5 pz calabacita@V;0 - aceite en aerosol@D' },
  { id: 'v-atun-camote', name: 'Atún con camote y ensalada', t: ['com'], src: 'var', of: 'pescado',
    note: '120 g de pescado = 1 lata de atún; 50 g de arroz = 70 g de camote cocido.',
    a: '2 pz atún en agua (lata)@P;210 g camote cocido@C;50 g aguacate@A;~0.15 pz lechuga@V;~1 pz jitomate@V;~0.5 pz pepino@V;~1 pz limón@F',
    n: '1 pz atún en agua (lata)@P;140 g camote cocido@C;50 g aguacate@A;~0.1 pz lechuga@V;~0.5 pz pepino@V;~1 pz limón@F' },
  { id: 'v-pescado-papa', name: 'Pescado empapelado con papa y verduras', t: ['com'], src: 'var', of: 'pescado',
    note: '50 g de arroz = 60 g de papa cocida.',
    a: '250 g pescado blanco@P;180 g papa cocida@C;50 g aguacate@A;~1 pz calabacita@V;~0.5 pz pimiento morrón@V;~0.25 pz cebolla@V;~1 pz limón@F',
    n: '120 g pescado blanco@P;120 g papa cocida@C;50 g aguacate@A;~0.5 pz calabacita@V;~0.25 pz pimiento morrón@V;~1 pz limón@F' },
  { id: 'v-pollo-camote', name: 'Pollo al horno con camote y ejotes', t: ['com'], src: 'var', of: 'pescado',
    note: '120 g de pescado = 100 g de pollo; 50 g de arroz = 70 g de camote cocido.',
    a: '210 g pechuga de pollo@P;210 g camote cocido@C;50 g aguacate@A;~100 g ejotes@V;0 - paprika@D;0 - aceite en aerosol@D',
    n: '100 g pechuga de pollo@P;140 g camote cocido@C;50 g aguacate@A;~70 g ejotes@V;0 - paprika@D;0 - aceite en aerosol@D' },

  // Colación
  { id: 'v-yogurt-kiwi', name: 'Yogurt con kiwi y almendras', t: ['col'], src: 'var', of: 'bowl',
    note: '150 g de fresas = 100 g de kiwi.',
    a: '200 g yogurt griego natural@L;30 g granola Gran Vita sin azúcar@C;100 g kiwi@F;15 pz almendras@A',
    n: '150 g yogurt griego natural@L;30 g granola Gran Vita sin azúcar@C;100 g kiwi@F;10 pz almendras@A' },
  { id: 'v-yogurt-choco', name: 'Yogurt con frutos rojos y chocolate amargo', t: ['col'], src: 'var', of: 'bowl',
    note: '150 g de fresas = 100 g de arándanos; 10 almendras = 18 g de chocolate amargo.',
    a: '200 g yogurt griego natural@L;30 g granola Gran Vita sin azúcar@C;100 g arándanos o zarzamoras@F;27 g chocolate amargo sin azúcar@A',
    n: '150 g yogurt griego natural@L;30 g granola Gran Vita sin azúcar@C;100 g arándanos o zarzamoras@F;18 g chocolate amargo sin azúcar@A' },
  { id: 'v-cottage-pina', name: 'Cottage con piña y nuez', t: ['col'], src: 'var', of: 'bowl',
    note: '200 g de yogurt = 180 g de cottage; 150 g de fresas = 120 g de piña; 10 almendras = 6 mitades de nuez.',
    a: '180 g queso cottage@L;30 g granola Gran Vita sin azúcar@C;120 g piña@F;9 pz nuez (mitades)@A',
    n: '135 g queso cottage@L;30 g granola Gran Vita sin azúcar@C;120 g piña@F;6 pz nuez (mitades)@A' },
  { id: 'v-yogurt-manzana', name: 'Yogurt con manzana, canela y crema de cacahuate', t: ['col'], src: 'var', of: 'bowl',
    note: '150 g de fresas = 1 manzana; 10 almendras = 15 g de crema de cacahuate.',
    a: '200 g yogurt griego natural@L;30 g granola Gran Vita sin azúcar@C;1 pz manzana@F;22 g crema de cacahuate sin azúcar@A;0 - canela@D',
    n: '150 g yogurt griego natural@L;30 g granola Gran Vita sin azúcar@C;1 pz manzana@F;15 g crema de cacahuate sin azúcar@A;0 - canela@D' },
  { id: 'v-shake-platano', name: 'Shake de plátano y crema de cacahuate', t: ['col'], src: 'var', of: 'shake', nAlt: 'bowl',
    note: '150 g de fresas = ½ plátano; 15 almendras = 22 g de crema de cacahuate. El niño come su bowl de yogurt.',
    a: '1 scoop proteína whey/ISO@P;200 ml leche de almendras sin azúcar@L;40 g avena@C;0.5 pz plátano@F;22 g crema de cacahuate sin azúcar@A', n: '' },

  // Cena
  { id: 'v-tacos-pollo', name: 'Tacos de pollo con nopales', t: ['cen'], src: 'var', of: 'tacos-asada',
    note: '100 g de res = 100 g de pollo.',
    a: '200 g pechuga de pollo@P;2 pz tortilla de maíz@C;50 g aguacate@A;~2 pz nopal@V;~0.25 pz cebolla@V',
    n: '100 g pechuga de pollo@P;2 pz tortilla de maíz@C;~2 pz nopal@V' },
  { id: 'v-sandwich-atun', name: 'Sándwich de atún', t: ['cen'], src: 'var', of: 'sandwich',
    note: '100 g de pollo = 1 lata de atún.',
    a: '2 pz atún en agua (lata)@P;2 reb pan Doble Cero Bimbo@C;50 g aguacate@A;~0.1 pz lechuga@V;~0.5 pz jitomate@V;~0.1 pz cebolla@V;~1 pz limón@F',
    n: '1 pz atún en agua (lata)@P;2 reb pan Doble Cero Bimbo@C;~0.1 pz lechuga@V;~0.5 pz jitomate@V;0 - mostaza@D' },
  { id: 'v-tostadas-pescado', name: 'Tostadas de pescado a la mexicana', t: ['cen'], src: 'var', of: 'tacos-asada',
    note: '100 g de res = 120 g de pescado; 1 tortilla = 1½ tostadas.',
    a: '240 g pescado blanco@P;3 pz tostada Sanísimo@C;50 g aguacate@A;~1 pz jitomate@V;~0.25 pz cebolla@V;~1 pz limón@F;0 - aceite en aerosol@D',
    n: '120 g pescado blanco@P;3 pz tostada Sanísimo@C;~0.5 pz jitomate@V;~1 pz limón@F;0 - aceite en aerosol@D' },
  { id: 'v-bistec-papa-cena', name: 'Bistec con papa y nopales', t: ['cen'], src: 'var', of: 'tacos-asada',
    note: '1 tortilla = 60 g de papa cocida.',
    a: '200 g res magra (bola o centro)@P;120 g papa cocida@C;50 g aguacate@A;~2 pz nopal@V;~0.25 pz cebolla@V',
    n: '100 g res magra (bola o centro)@P;120 g papa cocida@C;~2 pz nopal@V' },
  { id: 'v-ricecakes-pollo', name: 'Rice cakes con pollo y aguacate', t: ['cen'], src: 'var', of: 'tacos-asada',
    note: '100 g de res = 100 g de pollo; 1 tortilla = 2 rice cakes.',
    a: '200 g pechuga de pollo@P;4 pz rice cakes@C;50 g aguacate@A;~1 pz jitomate@V;~20 g espinaca@V',
    n: '100 g pechuga de pollo@P;4 pz rice cakes@C;~0.5 pz jitomate@V;~20 g espinaca@V' },
  { id: 'v-sandwich-claras', name: 'Sándwich de claras con espinaca', t: ['cen'], src: 'var', of: 'sandwich',
    note: '100 g de pollo = 200 g de claras.',
    a: '400 g claras de huevo@P;2 reb pan Doble Cero Bimbo@C;50 g aguacate@A;~30 g espinaca@V;~0.5 pz jitomate@V;0 - aceite en aerosol@D',
    n: '200 g claras de huevo@P;2 reb pan Doble Cero Bimbo@C;~20 g espinaca@V;~0.5 pz jitomate@V;0 - aceite en aerosol@D' },
];

export function parseIngs(s) {
  if (!s) return [];
  return s.split(';').map(x => {
    const m = x.match(/^(~?)([\d.]+)\s+(\S+)\s+(.+)@(\w)$/);
    if (!m) throw new Error('Ingrediente mal escrito: ' + x);
    return { q: +m[2], u: m[3], n: m[4], a: m[5], est: !!m[1] };
  });
}
export const RECIPES = R.map(r => ({ ...r, a: parseIngs(r.a), n: parseIngs(r.n) }));
export const LIBRE = { id: 'libre', name: 'Comida libre', t: ['des', 'alm', 'com', 'col', 'cen'], src: 'libre', a: [], n: [],
  note: 'Comida libre, no día libre. El plan permite una por semana y no es obligatoria.' };

// Tabla de equivalentes del nutriólogo: cada renglón vale lo mismo dentro de su grupo.
export const EQ = [
  { g: 'Carbohidratos', items: [['pan integral', 1, 'reb'], ['tostada Sanísimo', 1.5, 'pz'], ['Salmas Sanísimo', 1, 'paq'], ['tortilla de nopal', 2, 'pz'], ['tortilla de maíz', 1, 'pz'], ['arroz cocido', 50, 'g'], ['pasta cocida', 50, 'g'], ['camote cocido', 70, 'g'], ['papa cocida', 60, 'g'], ['avena', 20, 'g'], ['cereal de arroz o avena', 20, 'g'], ['rice cakes', 2, 'pz']] },
  { g: 'Frutas', items: [['manzana', 1, 'pz'], ['pera', 0.5, 'pz'], ['naranja chica', 2, 'pz'], ['kiwi', 100, 'g'], ['plátano', 0.5, 'pz'], ['uvas', 80, 'g'], ['fresas', 150, 'g'], ['arándanos o zarzamoras', 100, 'g'], ['sandía', 200, 'g'], ['melón', 180, 'g'], ['piña', 120, 'g'], ['mango', 100, 'g']] },
  { g: 'Grasas', items: [['aguacate', 35, 'g'], ['aceite de aguacate', 7, 'g'], ['aceite de oliva extra virgen', 7, 'g'], ['mantequilla', 10, 'g'], ['crema o mayonesa', 15, 'g']] },
  { g: 'Grasas y proteína vegetal', items: [['almendras', 10, 'pz'], ['nuez (mitades)', 6, 'pz'], ['chocolate amargo sin azúcar', 18, 'g'], ['crema de cacahuate sin azúcar', 15, 'g']] },
  { g: 'Proteína con grasa moderada', items: [['huevo', 1, 'pz'], ['requesón', 60, 'g'], ['queso panela', 40, 'g'], ['arrachera', 35, 'g'], ['salmón', 35, 'g']] },
  { g: 'Proteína baja en grasa', items: [['pechuga de pollo', 100, 'g'], ['res magra (bola o centro)', 100, 'g'], ['atún en agua (lata)', 1, 'pz'], ['pescado blanco', 120, 'g'], ['claras de huevo', 200, 'g'], ['proteína whey/ISO', 1, 'scoop']] },
  { g: 'Equivale a 1 scoop de proteína', items: [['proteína whey/ISO', 1, 'scoop'], ['claras de huevo', 200, 'g'], ['yogurt griego natural', 200, 'g'], ['pechuga de pollo', 100, 'g'], ['atún en agua (lata)', 1, 'pz'], ['queso cottage', 180, 'g'], ['leche LALA 100 proteína', 370, 'ml']] },
];
// pasillo de cada alimento de la tabla (para cuando se intercambia)
export const EQ_AISLE = {
  'pan integral': 'C', 'tostada Sanísimo': 'C', 'Salmas Sanísimo': 'C', 'tortilla de nopal': 'C', 'tortilla de maíz': 'C', 'arroz cocido': 'C', 'pasta cocida': 'C', 'camote cocido': 'C', 'papa cocida': 'C', 'avena': 'C', 'cereal de arroz o avena': 'C', 'rice cakes': 'C',
  'aceite de aguacate': 'D', 'aceite de oliva extra virgen': 'D', 'mantequilla': 'L', 'crema o mayonesa': 'L', 'aguacate': 'A',
  'almendras': 'A', 'nuez (mitades)': 'A', 'chocolate amargo sin azúcar': 'A', 'crema de cacahuate sin azúcar': 'A',
  'huevo': 'P', 'requesón': 'L', 'queso panela': 'L', 'arrachera': 'P', 'salmón': 'P', 'pechuga de pollo': 'P', 'res magra (bola o centro)': 'P', 'atún en agua (lata)': 'P', 'pescado blanco': 'P', 'claras de huevo': 'P', 'proteína whey/ISO': 'P', 'yogurt griego natural': 'L', 'queso cottage': 'L', 'leche LALA 100 proteína': 'L'
};

// Cómo se compra lo que el plan pesa cocido o cuenta por pieza
export const BUY = {
  'arroz cocido': { n: 'arroz (crudo)', k: 0.4, u: 'g' },
  'pasta cocida': { n: 'pasta (cruda)', k: 0.45, u: 'g' },
  'papa cocida': { n: 'papa', k: 1.05, u: 'g' },
  'camote cocido': { n: 'camote', k: 1.1, u: 'g' },
  'almendras': { n: 'almendras', k: 1.2, u: 'g' },
  'nuez (mitades)': { n: 'nuez', k: 2, u: 'g' },
};

export const TIPS = [
  ['Báscula y tazas medidoras', 'Su uso es obligatorio para seguir las porciones.'],
  ['Proteínas en crudo', 'Pollo, res, pescado y cerdo se pesan crudos.'],
  ['Carbohidratos cocidos', 'Arroz, pasta, papa, camote y frijol se pesan ya cocidos. Avena y cereal, en crudo.'],
  ['Aceite en aerosol', '2 a 3 segundos solo cuando sea necesario. Evitar aceites líquidos para cocinar.'],
  ['Sazonadores libres', 'Sal, ajo y cebolla en polvo, especias, canela, vainilla, Splenda o Stevia; jitomate, cebolla, champiñones y pimientos.'],
  ['Salsas permitidas', 'Valentina, Tabasco, chiles en conserva o cualquier salsa picante sin aceite ni grasa.'],
  ['Bebidas', 'Agua natural o de sabor sin azúcar, café negro, té. Cerca de 1 litro de agua por cada 20 kg de peso.'],
  ['Comida libre', 'Una por semana, no un día libre, y no es obligatoria.'],
];
