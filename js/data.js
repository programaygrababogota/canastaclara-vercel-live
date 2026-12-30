/* =========================================================
   CanastaClara — datos locales
   Aditivos frecuentes en alimentos empacados de la canasta
   familiar, normativas colombianas y fuentes de noticias.
   ========================================================= */
"use strict";

/* Riesgo: bajo | moderado | alto | debate
   Fuentes de referencia: EFSA (re-evaluation programme), JECFA/OMS, CSPI. */
const ADDITIVES = {
  "e100":  { nombre:"Curcumina", funcion:"Colorante", riesgo:"bajo", nota:"Colorante extraído de la cúrcuma. La EFSA lo considera seguro dentro de una ingesta diaria admisible de hasta 3 mg por kg de peso corporal.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e102":  { nombre:"Tartrazina", funcion:"Colorante amarillo", riesgo:"alto", nota:"Colorante azoico sintético. Un estudio de la Universidad de Southampton lo relacionó con hiperactividad infantil. En la Unión Europea el empaque debe advertir que «puede tener efectos negativos sobre la actividad y la atención de los niños».", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/1331" },
  "e104":  { nombre:"Amarillo de quinoleína", funcion:"Colorante amarillo-verdoso", riesgo:"moderado", nota:"Colorante sintético. La EFSA redujo su ingesta diaria admisible en la reevaluación de 2009. No está autorizado en alimentos en Estados Unidos ni en Japón.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e110":  { nombre:"Amarillo ocaso FCF", funcion:"Colorante amarillo-naranja", riesgo:"alto", nota:"Colorante azoico incluido en el estudio de Southampton sobre hiperactividad infantil. Puede causar reacciones en personas sensibles a la aspirina.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/1331" },
  "e120":  { nombre:"Carmín / ácido carmínico", funcion:"Colorante rojo", riesgo:"moderado", nota:"Colorante de origen animal, obtenido de la cochinilla. Puede causar reacciones alérgicas graves en personas sensibilizadas. No es apto para dietas vegetarianas.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e122":  { nombre:"Azorrubina / carmoisina", funcion:"Colorante rojo", riesgo:"alto", nota:"Colorante azoico incluido en el estudio de Southampton sobre hiperactividad infantil.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/1331" },
  "e124":  { nombre:"Rojo cochinilla A / Ponceau 4R", funcion:"Colorante rojo", riesgo:"alto", nota:"Colorante azoico incluido en el estudio de Southampton. En la Unión Europea el empaque debe advertir sobre posibles efectos en la atención de los niños.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/1331" },
  "e129":  { nombre:"Rojo allura AC", funcion:"Colorante rojo", riesgo:"alto", nota:"Colorante azoico incluido en el estudio de Southampton sobre hiperactividad infantil. Se usa con frecuencia en golosinas.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/1331" },
  "e133":  { nombre:"Azul brillante FCF", funcion:"Colorante azul", riesgo:"moderado", nota:"Colorante sintético que el tracto digestivo absorbe parcialmente. La EFSA fijó una ingesta diaria admisible de 6 mg por kg de peso corporal.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e150d":{ nombre:"Caramelo sulfito amónico", funcion:"Colorante caramelo (gaseosas)", riesgo:"moderado", nota:"Se usa en gaseosas de tipo cola. Contiene 4-metilimidazol, clasificado como posible carcinógeno (grupo 2B) por la Agencia Internacional para la Investigación del Cáncer. El estado de California lo incluye en la Proposición 65.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/2004" },
  "e202":  { nombre:"Sorbato de potasio", funcion:"Conservante", riesgo:"bajo", nota:"Conservante antimicrobiano de uso amplio. La EFSA lo considera seguro dentro de la ingesta diaria admisible.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e211":  { nombre:"Benzoato de sodio", funcion:"Conservante", riesgo:"moderado", nota:"Junto con el ácido ascórbico (E300) puede formar benceno, una sustancia carcinógena. Se usa con frecuencia en gaseosas y jugos envasados.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e220":  { nombre:"Dióxido de azufre", funcion:"Conservante y antioxidante", riesgo:"moderado", nota:"Sulfito que puede desencadenar crisis asmáticas en personas sensibles. Debe declararse como alérgeno.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e250":  { nombre:"Nitrito de sodio", funcion:"Conservante cárnico", riesgo:"alto", nota:"Se usa en embutidos y puede formar nitrosaminas, clasificadas como probables carcinógenos (grupo 2A). La EFSA considera seguros los niveles de uso actuales. La Agencia Internacional para la Investigación del Cáncer clasifica la carne procesada como carcinógena (grupo 1).", fuente:"https://www.iarc.who.int/news-events/iarc-monographs-evaluate-consumption-of-red-meat-and-processed-meat/" },
  "e251":  { nombre:"Nitrato de sodio", funcion:"Conservante cárnico", riesgo:"moderado", nota:"El organismo lo convierte en nitrito, por lo que aplican las mismas precauciones del nitrito de sodio (E250).", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e300":  { nombre:"Ácido ascórbico (vitamina C)", funcion:"Antioxidante", riesgo:"bajo", nota:"Vitamina C usada como antioxidante. Se considera seguro. En bebidas debe evitarse su combinación con benzoatos.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e320":  { nombre:"BHA (butilhidroxianisol)", funcion:"Antioxidante", riesgo:"alto", nota:"Antioxidante sintético para grasas, común en papas fritas y pasabocas. La Agencia Internacional para la Investigación del Cáncer lo clasifica como posible carcinógeno (grupo 2B).", fuente:"https://monographs.iarc.who.int/list-of-classifications" },
  "e321":  { nombre:"BHT (butilhidroxitolueno)", funcion:"Antioxidante", riesgo:"moderado", nota:"Antioxidante sintético usado en empaques y pasabocas. La EFSA redujo su ingesta diaria admisible y se estudian sus efectos hormonales.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/2588" },
  "e322":  { nombre:"Lecitina (soya/girasol)", funcion:"Emulsionante", riesgo:"bajo", nota:"Emulsionante de origen vegetal. La lecitina de soya debe declararse como alérgeno.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e330":  { nombre:"Ácido cítrico", funcion:"Acidulante", riesgo:"bajo", nota:"Acidulante de uso amplio. Se considera seguro.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e338":  { nombre:"Ácido fosfórico", funcion:"Acidulante (gaseosas)", riesgo:"moderado", nota:"Aporta fosfatos a la dieta. Según la EFSA, su consumo excesivo se asocia con riesgo cardiovascular y óseo.", fuente:"https://www.efsa.europa.eu/en/press/news/190712a" },
  "e407":  { nombre:"Carragenina", funcion:"Espesante y gelificante", riesgo:"moderado", nota:"Espesante obtenido de algas. Algunos estudios indican una posible inflamación intestinal, y la EFSA ha solicitado más datos para completar su evaluación.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/5238" },
  "e412":  { nombre:"Goma guar", funcion:"Espesante", riesgo:"bajo", nota:"Fibra vegetal. Se considera segura en los usos autorizados.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e415":  { nombre:"Goma xantana", funcion:"Espesante y estabilizante", riesgo:"bajo", nota:"Polisacárido obtenido por fermentación. La EFSA lo considera seguro.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e420":  { nombre:"Sorbitol", funcion:"Edulcorante y humectante", riesgo:"moderado", nota:"Polialcohol con efecto laxante cuando se consume en exceso, lo que debe advertirse en el empaque. Es común en chicles y golosinas sin azúcar.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e421":  { nombre:"Manitol", funcion:"Edulcorante", riesgo:"moderado", nota:"Polialcohol con efecto laxante en dosis altas.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e433":  { nombre:"Polisorbato 80", funcion:"Emulsionante", riesgo:"debate", nota:"Algunos estudios en animales lo relacionan con alteraciones de la microbiota intestinal.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e450":  { nombre:"Difosfatos", funcion:"Regulador de acidez", riesgo:"moderado", nota:"Fosfato añadido. La EFSA fijó una ingesta diaria admisible de 40 mg por kg de peso corporal para el conjunto de los fosfatos.", fuente:"https://www.efsa.europa.eu/en/press/news/190712a" },
  "e451":  { nombre:"Trifosfatos", funcion:"Conservante y regulador", riesgo:"moderado", nota:"Fosfato añadido. Aplican las mismas consideraciones de los difosfatos (E450).", fuente:"https://www.efsa.europa.eu/en/press/news/190712a" },
  "e452":  { nombre:"Polifosfatos", funcion:"Estabilizante", riesgo:"moderado", nota:"Fosfato añadido. Aplican las mismas consideraciones de los difosfatos (E450).", fuente:"https://www.efsa.europa.eu/en/press/news/190712a" },
  "e471":  { nombre:"Mono- y diglicéridos de ácidos grasos", funcion:"Emulsionante", riesgo:"bajo", nota:"Emulsionante de grasas. La EFSA no encontró motivos de preocupación en los usos actuales.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e475":  { nombre:"Ésteres poliglicéridos de ácidos grasos", funcion:"Emulsionante (chocolates)", riesgo:"bajo", nota:"Emulsionante usado en chocolates. Se considera seguro dentro de la ingesta diaria admisible.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e476":  { nombre:"Polirricinoleato de poliglicerol", funcion:"Emulsionante", riesgo:"bajo", nota:"Emulsionante usado en coberturas de chocolate. Se considera seguro dentro de la ingesta diaria admisible.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e500":  { nombre:"Bicarbonato de sodio", funcion:"Gasificante", riesgo:"bajo", nota:"Gasificante común en panadería. Se considera seguro.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e621":  { nombre:"Glutamato monosódico (MSG)", funcion:"Potenciador de sabor", riesgo:"moderado", nota:"Se usa con frecuencia en papas fritas y pasabocas. En 2017 la EFSA fijó una ingesta diaria admisible de 30 mg por kg de peso corporal por sus posibles efectos en dosis altas.", fuente:"https://www.efsa.europa.eu/en/press/news/170712" },
  "e627":  { nombre:"Guanilato disódico", funcion:"Potenciador de sabor", riesgo:"moderado", nota:"Se usa junto con el glutamato monosódico. Contiene purinas, por lo que las personas con gota deben moderar su consumo.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e631":  { nombre:"Inosinato disódico", funcion:"Potenciador de sabor", riesgo:"moderado", nota:"Se usa en pasabocas. Contiene purinas, por lo que las personas con gota o hiperuricemia deben moderar su consumo.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e635":  { nombre:"Ribonucleótidos disódicos", funcion:"Potenciador de sabor", riesgo:"moderado", nota:"Combinación de guanilato (E627) e inosinato (E631). Aplican las mismas precauciones de ambos.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e950":  { nombre:"Acesulfamo K", funcion:"Edulcorante", riesgo:"debate", nota:"Edulcorante intenso. La Resolución 2492 de 2022 exige el sello «CONTIENE EDULCORANTES» en Colombia. Algunos estudios recientes cuestionan sus efectos metabólicos a largo plazo.", fuente:"https://www.minsalud.gov.co/Ministerio/Institucional/Proceso%20participativo/Resoluci%C3%B3n%202492%20de%202022.pdf" },
  "e951":  { nombre:"Aspartamo", funcion:"Edulcorante", riesgo:"debate", nota:"En 2023 la Agencia Internacional para la Investigación del Cáncer lo clasificó como posible carcinógeno (grupo 2B), y el comité de expertos en aditivos de la Organización Mundial de la Salud mantuvo la ingesta diaria admisible en 40 mg por kg de peso corporal. No es apto para personas con fenilcetonuria. En Colombia exige el sello de edulcorantes.", fuente:"https://www.who.int/news/item/14-07-2023-aspartame-hazard-and-risk-assessment-results-released" },
  "e952":  { nombre:"Ciclamato", funcion:"Edulcorante", riesgo:"moderado", nota:"No está autorizado en Estados Unidos desde 1969. En la Unión Europea y en Colombia se permite con límites.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e954":  { nombre:"Sacarina", funcion:"Edulcorante", riesgo:"moderado", nota:"Fue retirada de las listas de carcinógenos de Estados Unidos en 2000. Tiene una ingesta diaria admisible de 5 mg por kg de peso corporal.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e955":  { nombre:"Sucralosa", funcion:"Edulcorante", riesgo:"debate", nota:"En 2023 la Organización Mundial de la Salud desaconsejó el uso de edulcorantes para controlar el peso por sus posibles efectos metabólicos. En Colombia exige el sello de edulcorantes.", fuente:"https://www.who.int/news/item/15-05-2023-who-advises-not-to-use-non-sugar-sweeteners-for-weight-control-in-newly-released-guideline" },
  "e960":  { nombre:"Glucósidos de esteviol (stevia)", funcion:"Edulcorante natural", riesgo:"bajo", nota:"Edulcorante de origen vegetal con una ingesta diaria admisible de 4 mg por kg de peso corporal. En Colombia exige el sello de edulcorantes.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e967":  { nombre:"Xilitol", funcion:"Edulcorante", riesgo:"moderado", nota:"Polialcohol con efecto laxante. Es tóxico para los perros.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e1442":{ nombre:"Almidón modificado (hidroxipropil)", funcion:"Espesante", riesgo:"bajo", nota:"Almidón modificado usado en salsas y lácteos. Se considera seguro en los usos autorizados.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" }
};

const RISK_LABEL = { bajo:"Bajo (clasificación propia)", moderado:"Moderado (clasificación propia)", alto:"Alto (clasificación propia)", debate:"En debate (clasificación propia)", desconocido:"Sin evaluación" };

/* Categorías rápidas de canasta familiar (tags de Open Food Facts) */
const QUICK_CATEGORIES = [
  { label:"Golosinas", tag:"en:confectioneries" },
  { label:"Papas y snacks", tag:"en:crisps" },
  { label:"Leches", tag:"en:milks" },
  { label:"Bebidas azucaradas", tag:"en:sweetened-beverages" },
  { label:"Gaseosas", tag:"en:sodas" },
  { label:"Galletas", tag:"en:biscuits" },
  { label:"Chocolates", tag:"en:chocolates" },
  { label:"Cereales de caja", tag:"en:breakfast-cereals" },
  { label:"Yogures", tag:"en:yogurts" },
  { label:"Embutidos", tag:"en:processed-meats" },
  { label:"Panadería empacada", tag:"en:breads" },
  { label:"Salsas", tag:"en:sauces" }
];

/* Sellos de advertencia frontal — Resolución 2492 de 2022 (MinSalud).
   Umbrales implementados (alimentos sólidos, por 100 g; líquidos por 100 ml).
   Aproximación educativa basada en la tabla de la resolución. */
/* Sellos según Res. 2492 de 2022 (corregida por Res. 254 de 2023, tabla 17).
   Se estiman con datos de Open Food Facts; el sello oficial lo define el fabricante.
   pct: % de la energía; kcalPorG: kcal por gramo del nutriente. */
const SELLOS_RULES = [
  { id:"azucares",  sello:"EXCESO EN AZÚCARES",         nutriente:"sugars_100g",        kcalPorG:4, pct:10 },
  { id:"saturadas", sello:"EXCESO EN GRASAS SATURADAS", nutriente:"saturated-fat_100g", kcalPorG:9, pct:10 },
  { id:"trans",     sello:"EXCESO EN GRASAS TRANS",     nutriente:"trans-fat_100g",     kcalPorG:9, pct:1 },
  { id:"sodio",     sello:"EXCESO EN SODIO",            nutriente:"sodium_100g",        mgPorKcal:1, solidoMg:300, liquidoMg:40 }
];

/* Normativa que se muestra en Noticias */
const NORMATIVAS = [
  { titulo:'Ley 2120 de 2021', entidad:'Congreso', anio:'2021', resumen:'Establece la obligación de informar el exceso de nutrientes críticos en los alimentos empacados.', url:'https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=115623' },
  { titulo:'Resolución 2492 de 2022', entidad:'Ministerio de Salud', anio:'2022', resumen:'Define los sellos negros octagonales «EXCESO EN» azúcares, grasas saturadas, grasas trans y sodio; y «CONTIENE EDULCORANTES».', url:'https://normograma.invima.gov.co/compilacion/docs/resolucion_minsaludps_2492_2022.htm' },
  { titulo:'Resolución 254 de 2023', entidad:'Ministerio de Salud', anio:'2023', resumen:'Corrige los umbrales de la tabla 17 de la Resolución 2492 de 2022.', url:'https://normograma.invima.gov.co/compilacion/docs/resolucion_minsaludps_0254_2023.htm' },
  { titulo:'Resolución 2606 de 2009', entidad:'Ministerio de la Protección Social', anio:'2009', resumen:'Establece las condiciones de uso y las dosis de los aditivos.', url:'https://normograma.invima.gov.co/compilacion/docs/resolucion_minproteccion_2606_2009.htm' },
  { titulo:'Aditivos en la Unión Europea', entidad:'Comisión Europea', anio:'Actualización permanente', resumen:'Lista de aditivos autorizados y sus condiciones (Reglamento 1333 de 2008).', url:'https://food.ec.europa.eu/food-safety/food-improvement-agents/additives/database_en' }
];

/* Portales oficiales y de vigilancia para noticias/alertas */
const NEWS_SOURCES = [
  { nombre:"INVIMA, alertas sanitarias", desc:"Retiros y alertas de alimentos.", url:"https://www.invima.gov.co/alertas-sanitarias", tipo:"oficial" },
  { nombre:"Superintendencia de Industria y Comercio", desc:"Sanciones y reclamos.", url:"https://www.sic.gov.co/tema/proteccion-del-consumidor", tipo:"oficial" },
  { nombre:"Ministerio de Salud y Protección Social", desc:"Normas de etiquetado y nutrición.", url:"https://www.minsalud.gov.co", tipo:"oficial" },
  { nombre:"Datos del INVIMA en datos.gov.co", desc:"Datos abiertos de registros y establecimientos.", url:"https://www.datos.gov.co/browse?limitTo=datasets&q=invima", tipo:"datos" },
  { nombre:"Open Food Facts", desc:"Base colaborativa de alimentos.", url:"https://co.openfoodfacts.org", tipo:"datos" }
];

/* Antecedentes sancionatorios con fuente pública.
   Se relacionan por nombre de marca o titular. */
const SANCIONES = [
  { id:"alpina-2013", empresas:["alpina"], fecha:"2013-12-31", autoridad:"Superintendencia de Industria y Comercio", ref:"Resolución 93967 de 2013",
    tema:"Publicidad engañosa (artículo 23 de la Ley 1480 de 2011)", monto:"$884.250.000", estado:"Decisión de primera instancia. Su estado actual debe consultarse en la entidad.",
    url:"https://www.asuntoslegales.com.co/actualidad/sancionan-a-alpina-con-800-millones-por-falsa-publicidad-2098053" },
  { id:"lactosuero-2025", empresas:["gloria","lactalis","hacienda san mateo","sabanalac"], fecha:"2025-02-01", autoridad:"Superintendencia de Industria y Comercio", ref:"Resolución 4168 de 2025",
    tema:"Lactosuero en leche entera", monto:"Más de $21.000 millones entre cuatro empresas", estado:"Recursos resueltos con la Resolución 102925 del 5 de diciembre de 2025. Lactalis anunció acciones legales.",
    url:"https://www.larepublica.co/empresas/sic-termina-el-caso-de-lactosuero-con-sancion-por-21-000-millones-a-cuatro-empresas-4061396" }
];
