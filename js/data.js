/* =========================================================
   CanastaClara — datos curados
   Aditivos frecuentes en alimentos empacados de la canasta
   familiar, normativas colombianas y fuentes de noticias.
   ========================================================= */
"use strict";

/* Riesgo: bajo | moderado | alto | debate
   Fuentes de referencia: EFSA (re-evaluation programme), JECFA/OMS, CSPI. */
const ADDITIVES = {
  "e100":  { nombre:"Curcumina", funcion:"Colorante", riesgo:"bajo", nota:"Colorante natural de la cúrcuma. Considerado seguro por la EFSA dentro de la ingesta diaria admisible (IDA 0-3 mg/kg).", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e102":  { nombre:"Tartrazina", funcion:"Colorante amarillo", riesgo:"alto", nota:"Colorante azoico sintético. La EFSA lo vinculó con hiperactividad infantil (estudio Southampton); en la UE obliga la advertencia 'puede tener efectos negativos sobre la actividad y la atención de los niños'. Frecuente en golosinas y bebidas en Colombia.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/1331" },
  "e104":  { nombre:"Amarillo de quinoleína", funcion:"Colorante amarillo-verdoso", riesgo:"moderado", nota:"Colorante azoico; la EFSA redujo su IDA tras la reevaluación de 2009. Prohibido en EE. UU. y Japón.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e110":  { nombre:"Amarillo ocaso FCF", funcion:"Colorante amarillo-naranja", riesgo:"alto", nota:"Colorante azoico del grupo Southampton. Puede provocar reacciones en personas sensibles a la aspirina y se asocia con hiperactividad infantil.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/1331" },
  "e120":  { nombre:"Carmín / ácido carmínico", funcion:"Colorante rojo", riesgo:"moderado", nota:"Origen animal (cochinilla). Puede causar alergias severas en personas sensibilizadas. No apto para dietas vegetarianas.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e122":  { nombre:"Azorrubina / carmoisina", funcion:"Colorante rojo", riesgo:"alto", nota:"Colorante azoico del grupo Southampton asociado a hiperactividad infantil.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/1331" },
  "e124":  { nombre:"Rojo cochinilla A / Ponceau 4R", funcion:"Colorante rojo", riesgo:"alto", nota:"Colorante azoico del grupo Southampton; requiere advertencia en la UE por posibles efectos en la atención infantil.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/1331" },
  "e129":  { nombre:"Rojo allura AC", funcion:"Colorante rojo", riesgo:"alto", nota:"Colorante azoico del grupo Southampton. Muy usado en golosinas colombianas. La EFSA mantiene vigilancia sobre su consumo infantil.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/1331" },
  "e133":  { nombre:"Azul brillante FCF", funcion:"Colorante azul", riesgo:"moderado", nota:"Colorante sintético; absorbido parcialmente por el tracto digestivo. IDA 6 mg/kg según EFSA.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e150d":{ nombre:"Caramelo sulfito amónico", funcion:"Colorante caramelo (gaseosas)", riesgo:"moderado", nota:"Usado en gaseosas tipo cola. Contiene 4-metilimidazol (4-MEI), clasificado como posible carcinógeno (IARC 2B). California lo lista en la Prop. 65.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/2004" },
  "e202":  { nombre:"Sorbato de potasio", funcion:"Conservante", riesgo:"bajo", nota:"Conservante antimicrobiano de amplio uso. Considerado seguro por JECFA/EFSA dentro de la IDA.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e211":  { nombre:"Benzoato de sodio", funcion:"Conservante", riesgo:"moderado", nota:"En presencia de ácido ascórbico (E300) puede formar benceno, un carcinógeno. Muy común en gaseosas y jugos envasados colombianos.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e220":  { nombre:"Dióxido de azufre", funcion:"Conservante / antioxidante", riesgo:"moderado", nota:"Sulfito: puede desencadenar crisis asmáticas en personas sensibles. Declaración obligatoria como alérgeno.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e250":  { nombre:"Nitrito de sodio", funcion:"Conservante cárnico", riesgo:"alto", nota:"Usado en embutidos. Puede formar nitrosaminas (carcinógenos IARC 2A). La EFSA confirmó seguridad en niveles actuales, pero la IARC clasifica la carne procesada como carcinógena (grupo 1).", fuente:"https://www.iarc.who.int/news-events/iarc-monographs-evaluate-consumption-of-red-meat-and-processed-meat/" },
  "e251":  { nombre:"Nitrato de sodio", funcion:"Conservante cárnico", riesgo:"moderado", nota:"Se convierte en nitrito en el organismo; mismas precauciones que el E250 en embutidos.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e300":  { nombre:"Ácido ascórbico (vitamina C)", funcion:"Antioxidante", riesgo:"bajo", nota:"Vitamina C usada como antioxidante. Seguro; evitar combinación con benzoatos en bebidas.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e320":  { nombre:"BHA (butilhidroxianisol)", funcion:"Antioxidante", riesgo:"alto", nota:"Antioxidante sintético de grasas. La IARC lo clasifica como posible carcinógeno humano (2B). Común en papas fritas y snacks.", fuente:"https://monographs.iarc.who.int/list-of-classifications" },
  "e321":  { nombre:"BHT (butilhidroxitolueno)", funcion:"Antioxidante", riesgo:"moderado", nota:"Antioxidante sintético común en empaques y snacks. La EFSA lo reevaluó con IDA reducida; en revisión por efectos hormonales.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/2588" },
  "e322":  { nombre:"Lecitina (soya/girasol)", funcion:"Emulsionante", riesgo:"bajo", nota:"Emulsionante natural. La de soya es alérgeno de declaración obligatoria.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e330":  { nombre:"Ácido cítrico", funcion:"Acidulante", riesgo:"bajo", nota:"Acidulante de amplio uso; considerado seguro.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e338":  { nombre:"Ácido fosfórico", funcion:"Acidulante (gaseosas)", riesgo:"moderado", nota:"Aporta carga de fosfatos; el exceso dietético de fosfato se asocia con riesgo cardiovascular y óseo según la EFSA.", fuente:"https://www.efsa.europa.eu/en/press/news/190712a" },
  "e407":  { nombre:"Carragenina", funcion:"Espesante / gelificante", riesgo:"moderado", nota:"Espesante de algas. Estudios sugieren posible inflamación intestinal; la EFSA mantiene su evaluación bajo observación.", fuente:"https://www.efsa.europa.eu/en/efsajournal/pub/5238" },
  "e412":  { nombre:"Goma guar", funcion:"Espesante", riesgo:"bajo", nota:"Fibra vegetal; segura dentro de usos autorizados.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e415":  { nombre:"Goma xantana", funcion:"Espesante / estabilizante", riesgo:"bajo", nota:"Polisacárido fermentado; considerado seguro por la EFSA.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e420":  { nombre:"Sorbitol", funcion:"Edulcorante / humectante", riesgo:"moderado", nota:"Polialcohol: efecto laxante en consumo elevado (advertencia obligatoria). Común en chicles y golosinas 'sin azúcar'.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e421":  { nombre:"Manitol", funcion:"Edulcorante", riesgo:"moderado", nota:"Polialcohol con efecto laxante en dosis altas.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e433":  { nombre:"Polisorbato 80", funcion:"Emulsionante", riesgo:"debate", nota:"Estudios en animales lo vinculan con alteraciones de la microbiota intestinal; la EFSA lo reevalúa.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e450":  { nombre:"Difosfatos", funcion:"Regulador de acidez", riesgo:"moderado", nota:"Fosfato añadido: la EFSA fijó IDA grupal de 40 mg/kg por preocupación cardiovascular.", fuente:"https://www.efsa.europa.eu/en/press/news/190712a" },
  "e451":  { nombre:"Trifosfatos", funcion:"Conservante / regulador", riesgo:"moderado", nota:"Fosfato añadido; ver E450.", fuente:"https://www.efsa.europa.eu/en/press/news/190712a" },
  "e452":  { nombre:"Polifosfatos", funcion:"Estabilizante", riesgo:"moderado", nota:"Fosfato añadido; ver E450.", fuente:"https://www.efsa.europa.eu/en/press/news/190712a" },
  "e471":  { nombre:"Mono- y diglicéridos de ácidos grasos", funcion:"Emulsionante", riesgo:"bajo", nota:"Emulsionante de grasas; la EFSA lo considera sin preocupación en usos actuales.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e475":  { nombre:"Ésteres poliglicéridos de ácidos grasos", funcion:"Emulsionante (chocolates)", riesgo:"bajo", nota:"Reduce manteca de cacao en chocolates económicos; seguro en IDA.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e476":  { nombre:"Polirricinoleato de poliglicerol", funcion:"Emulsionante", riesgo:"bajo", nota:"Usado en coberturas de chocolate; seguro en IDA.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e500":  { nombre:"Bicarbonato de sodio", funcion:"Gasificante", riesgo:"bajo", nota:"Gasificante común en panadería; seguro.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e621":  { nombre:"Glutamato monosódico (MSG)", funcion:"Potenciador de sabor", riesgo:"moderado", nota:"Muy usado en papas y snacks. La EFSA fijó IDA de 30 mg/kg (2017) por posibles efectos en dosis altas; el 'síndrome del restaurante chino' no fue confirmado, pero se recomienda moderación.", fuente:"https://www.efsa.europa.eu/en/press/news/170712" },
  "e627":  { nombre:"Guanilato disódico", funcion:"Potenciador de sabor", riesgo:"moderado", nota:"Suele acompañar al MSG; personas con gota deben moderarlo (purinas).", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e631":  { nombre:"Inosinato disódico", funcion:"Potenciador de sabor", riesgo:"moderado", nota:"Potenciador común en snacks; precaución en gota y hiperuricemia.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e635":  { nombre:"Ribonucleótidos disódicos", funcion:"Potenciador de sabor", riesgo:"moderado", nota:"Combinación de E627+E631; mismo perfil de precaución.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e950":  { nombre:"Acesulfamo K", funcion:"Edulcorante", riesgo:"debate", nota:"Edulcorante intenso. La Resolución 2492 de 2022 exige sello frontal 'CONTIENE EDULCORANTES' en Colombia. Estudios recientes cuestionan efectos metabólicos a largo plazo.", fuente:"https://www.minsalud.gov.co/Ministerio/Institucional/Proceso%20participativo/Resoluci%C3%B3n%202492%20de%202022.pdf" },
  "e951":  { nombre:"Aspartamo", funcion:"Edulcorante", riesgo:"debate", nota:"En 2023 la IARC lo clasificó como 'posiblemente carcinógeno' (2B) mientras JECFA mantuvo la IDA de 40 mg/kg. No apto para fenilcetonúricos. En Colombia exige sello frontal de edulcorantes.", fuente:"https://www.who.int/news/item/14-07-2023-aspartame-hazard-and-risk-assessment-results-released" },
  "e952":  { nombre:"Ciclamato", funcion:"Edulcorante", riesgo:"moderado", nota:"Prohibido en EE. UU. desde 1969; autorizado en la UE y Colombia con límites.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e954":  { nombre:"Sacarina", funcion:"Edulcorante", riesgo:"moderado", nota:"Edulcorante histórico; retirado de listas de carcinógenos en 2000, pero con IDA establecida (5 mg/kg).", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e955":  { nombre:"Sucralosa", funcion:"Edulcorante", riesgo:"debate", nota:"La OMS desaconsejó en 2023 el uso de edulcorantes sin azúcar para control de peso por posibles efectos metabólicos. Sello frontal obligatorio en Colombia.", fuente:"https://www.who.int/news/item/15-05-2023-who-advises-not-to-use-non-sugar-sweeteners-for-weight-control-in-newly-released-guideline" },
  "e960":  { nombre:"Glucósidos de esteviol (stevia)", funcion:"Edulcorante natural", riesgo:"bajo", nota:"Edulcorante de origen vegetal; IDA 4 mg/kg. Aun así requiere sello frontal de edulcorante en Colombia.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e967":  { nombre:"Xilitol", funcion:"Edulcorante", riesgo:"moderado", nota:"Polialcohol con efecto laxante; altamente tóxico para perros (precaución en hogares con mascotas).", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" },
  "e1442":{ nombre:"Almidón modificado (hidroxipropil)", funcion:"Espesante", riesgo:"bajo", nota:"Almidón modificado común en salsas y lácteos; seguro en usos autorizados.", fuente:"https://www.efsa.europa.eu/en/topics/topic/food-additives" }
};

const RISK_LABEL = { bajo:"Bajo · editorial", moderado:"Moderado · editorial", alto:"Alto · editorial", debate:"Debate · editorial", desconocido:"Sin evaluación" };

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

/* Normativas colombianas reales y vigentes (referencia estable) */
const NORMATIVAS = [
  { titulo:'Ley 2120 de 2021', entidad:'Congreso', anio:'2021', resumen:'Obliga a informar con claridad el exceso de nutrientes críticos en alimentos empacados.', url:'https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=115623' },
  { titulo:'Resolución 2492 de 2022', entidad:'MinSalud', anio:'2022', resumen:'Sellos negros octagonales "EXCESO EN" azúcares, grasas saturadas, grasas trans y sodio; y "CONTIENE EDULCORANTES".', url:'https://normograma.invima.gov.co/compilacion/docs/resolucion_minsaludps_2492_2022.htm' },
  { titulo:'Resolución 254 de 2023', entidad:'MinSalud', anio:'2023', resumen:'Corrige los umbrales de la Res. 2492 (tabla 17).', url:'https://normograma.invima.gov.co/compilacion/docs/resolucion_minsaludps_0254_2023.htm' },
  { titulo:'Resolución 2606 de 2009', entidad:'MinProtección', anio:'2009', resumen:'Marco general de aditivos: condiciones de uso y dosis.', url:'https://normograma.invima.gov.co/compilacion/docs/resolucion_minproteccion_2606_2009.htm' },
  { titulo:'Aditivos en la UE', entidad:'Comisión Europea', anio:'Base viva', resumen:'Lista de aditivos autorizados y sus condiciones (Reglamento CE 1333/2008).', url:'https://food.ec.europa.eu/food-safety/food-improvement-agents/additives/database_en' }
];

/* Portales oficiales y de vigilancia para noticias/alertas */
const NEWS_SOURCES = [
  { nombre:"INVIMA · Alertas sanitarias", desc:"Retiros y alertas de alimentos.", url:"https://www.invima.gov.co/alertas-sanitarias", tipo:"oficial" },
  { nombre:"SIC · Protección al consumidor", desc:"Sanciones y reclamos.", url:"https://www.sic.gov.co/tema/proteccion-del-consumidor", tipo:"oficial" },
  { nombre:"MinSalud", desc:"Normas de etiquetado y nutrición.", url:"https://www.minsalud.gov.co", tipo:"oficial" },
  { nombre:"datos.gov.co · INVIMA", desc:"Datos abiertos de registros y establecimientos.", url:"https://www.datos.gov.co/browse?limitTo=datasets&q=invima", tipo:"datos" },
  { nombre:"Open Food Facts", desc:"Base colaborativa de alimentos.", url:"https://co.openfoodfacts.org", tipo:"datos" }
];

/* Contenido del ticker */
const TICKER_ITEMS = [
  "<b>SELLOS</b> — Res. 2492/2022: negro octagonal = exceso de un nutriente",
  "<b>INVIMA</b> — Verifica el registro sanitario antes de comprar",
  "<b>NOVA 4</b> — Ultraprocesado: muchos aditivos, pocos alimentos enteros",
  "<b>EFSA / UE</b> — Evaluar y autorizar son funciones distintas"
];

/* Enlaces externos útiles para fichas de empresa */
const EXTERNAL_LINKS = {
  invimaConsulta: "https://www.invima.gov.co",
  sic: "https://www.sic.gov.co",
  datosAbiertos: "https://www.datos.gov.co",
  camaras: "https://www.rues.org.co"
};

/* Antecedentes sancionatorios con fuente pública (curado, solo hechos verificados).
   Coincidencia por nombre de marca/titular: es una pista, no una prueba. */
const SANCIONES = [
  { id:"alpina-2013", empresas:["alpina"], fecha:"2013-12-31", autoridad:"SIC", ref:"Res. 93967 de 2013",
    tema:"Publicidad engañosa (art. 23, Ley 1480/2011)", monto:"$884.250.000", estado:"Primera instancia; verifica su estado actual en la SIC.",
    url:"https://www.asuntoslegales.com.co/actualidad/sancionan-a-alpina-con-800-millones-por-falsa-publicidad-2098053" },
  { id:"lactosuero-2025", empresas:["gloria","lactalis","hacienda san mateo","sabanalac"], fecha:"2025-02-01", autoridad:"SIC", ref:"Res. 4168 de 2025",
    tema:"Lactosuero en leche entera", monto:"Más de $21.000 millones entre cuatro empresas", estado:"Recursos resueltos con la Res. 102925 del 5-dic-2025; Lactalis anunció acciones legales.",
    url:"https://www.larepublica.co/empresas/sic-termina-el-caso-de-lactosuero-con-sancion-por-21-000-millones-a-cuatro-empresas-4061396" }
];
