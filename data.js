// Stickers, covers and countries. Every drawing is original.
const STICKERS = {
  any: "case:Suitcase,camera:Camera,hat:Girl in a hat,cat:Cat,dog:Dog,bear:Bear,sun:Sun,cloud:Cloud,umb:Girl with an umbrella,tea:Tea,onigiri:Rice ball,wow:Wow",
  jp: "torii:Red gate,fuji:Mount Fuji,ramen:Ramen,sushi:Sushi,dango:Dango,daruma:Daruma,sakura:Cherry blossom,lantern:Lantern",
  kr: "hanok:Hanok house,hanbok:Hanbok,tower:Seoul tower,bibimbap:Bibimbap,tteok:Tteokbokki,gimbap:Gimbap,kimchi:Kimchi jar,tiger:Tiger",
  cn: "wall:Great Wall,panda:Panda,temple:Temple,dumpling:Dumpling,bao:Bao,hotpot:Hotpot,teapot:Teapot,lantern:Lantern",
  tw: "tower:Taipei 101,boba:Bubble tea,skylantern:Sky lantern,stall:Night market,cake:Pineapple cake,mangoice:Mango ice,temple:Temple,bear:Black bear",
  hk: "junk:Junk boat,tram:Tram,skyline:Skyline,peaktram:Peak tram,dimsum:Dim sum,eggtart:Egg tart,milktea:Milk tea,waffle:Egg waffle",
  th: "elephant:Elephant,tuktuk:Tuk tuk,wat:Golden temple,longtail:Longtail boat,padthai:Pad thai,mango:Mango sticky rice,tomyum:Tom yum,coconut:Coconut",
  vn: "nonla:Leaf hat,halong:Ha Long Bay,hoian:Hoi An lanterns,moto:Motorbike,pho:Pho,banhmi:Banh mi,coffee:Coffee,lotus:Lotus",
  my: "towers:Twin towers,nasilemak:Nasi lemak,satay:Satay,tehtarik:Teh tarik,durian:Durian,hibiscus:Hibiscus,wau:Wau kite,orangutan:Orangutan",
  sg: "merlion:Merlion,mbs:Marina Bay,supertree:Supertrees,orchid:Orchid,chickenrice:Chicken rice,kaya:Kaya toast,crab:Chilli crab,ice:Ice kacang",
  id: "stupa:Borobudur,gate:Bali gate,terrace:Rice terraces,volcano:Volcano,nasigoreng:Nasi goreng,frangipani:Frangipani,monkey:Monkey,komodo:Komodo dragon",
  ph: "jeepney:Jeepney,island:Island,bangka:Bangka boat,halohalo:Halo-halo,pandesal:Pandesal,mango:Mango,parol:Parol star,tarsier:Tarsier",
  in: "taj:Taj Mahal,elephant:Elephant,peacock:Peacock,rickshaw:Auto rickshaw,chai:Chai,samosa:Samosa,thali:Thali,marigold:Marigold",
  au: "opera:Opera House,kangaroo:Kangaroo,koala:Koala,possum:Possum,uluru:Uluru,surf:Surfboard,flatwhite:Flat white,barbie:Barbecue",
  nz: "kiwi:Kiwi,sheep:Sheep,mountain:Mountains,fern:Fern,rounddoor:Round door,van:Campervan,kiwifruit:Kiwifruit,pavlova:Pavlova",
  gb: "bigben:Big Ben,bus:Red bus,phonebox:Phone box,guard:Guard,teacup:Cup of tea,scone:Scone,corgi:Corgi,umbrella:Umbrella",
  fr: "eiffel:Eiffel Tower,croissant:Croissant,baguette:Baguette,macaron:Macarons,crepe:Crepe,cheese:Cheese,beret:Beret,lavender:Lavender",
  it: "colosseum:Colosseum,pisa:Leaning tower,gondola:Gondola,vespa:Scooter,pizza:Pizza,spaghetti:Spaghetti,gelato:Gelato,moka:Moka pot",
  es: "sagrada:Tall church,guitar:Guitar,fan:Fan,bull:Bull,paella:Paella,churros:Churros,sangria:Sangria,orange:Orange",
  ch: "matterhorn:Matterhorn,chalet:Chalet,cablecar:Cable car,cow:Cow,fondue:Fondue,chocolate:Chocolate,cheese:Cheese,edelweiss:Edelweiss",
  nl: "windmill:Windmill,houses:Canal houses,bike:Bike,tulip:Tulip,clog:Clog,cheese:Cheese,stroopwafel:Stroopwafel,pancake:Pancakes",
  de: "castle:Castle,gate:Brandenburg Gate,pretzel:Pretzel,sausage:Sausage,beer:Beer,cake:Black Forest cake,heart:Gingerbread heart,nutcracker:Nutcracker",
  gr: "dome:Blue dome,temple:Temple,boat:Boat,cat:Cat,donkey:Donkey,olive:Olives,salad:Greek salad,gyro:Gyros",
  tr: "balloon:Hot air balloon,mosque:Mosque,tram:Tram,evileye:Blue eye,tea:Tea,baklava:Baklava,simit:Simit,tulip:Tulip",
  us: "liberty:Statue of Liberty,bridge:Golden Gate,taxi:Yellow taxi,cactus:Cactus,burger:Burger,hotdog:Hot dog,donut:Donut,popcorn:Popcorn"
};
const STICKER_NAME = {}, STICKER_SETS = {};
for (const cc in STICKERS) STICKER_SETS[cc] = STICKERS[cc].split(",").map((x) => { const [k, n] = x.split(":"); STICKER_NAME[cc + "-" + k] = n; return cc + "-" + k; });

const COVERS = { japan: "Red gate", palace: "Palace", city: "City at night", dates: "Beach", ocean: "Sea", ship: "Ship", train: "Train", road: "Road trip", mountain: "Mountains", forest: "Forest", balloon: "Balloons", castle: "Castle", gables: "Cottage", holiday: "Snow", lavender: "Lavender", desert: "Desert", merry: "Merry-go-round", london: "London", paris: "Paris", seine: "Paris at night", cafe: "Cafe", italy: "Italy" };
const COVER_FOR = { jp: "japan", kr: "palace", cn: "palace", tw: "palace", hk: "city", sg: "city", us: "city", ae: "desert", eg: "desert", ma: "desert", sa: "desert", jo: "desert", gb: "london", fr: "paris", it: "italy", pt: "italy", es: "italy", ch: "train", at: "mountain", nz: "mountain", no: "mountain", ca: "mountain", np: "mountain", is: "mountain", de: "castle", cz: "castle", tr: "balloon", au: "road", nl: "gables", ie: "gables", fi: "holiday", se: "holiday", gr: "ship", th: "dates", vn: "dates", my: "dates", id: "dates", ph: "dates", mv: "dates", lk: "dates", mu: "dates", fj: "dates" };

const COLOURS = {
  blue: { n: "Blue", c: "#bcd5ec", s: "#8db3d6", w: "b-blue" },
  pink: { n: "Pink", c: "#f8ccd3", s: "#e2a3ae", w: "b-pink" },
  mint: { n: "Mint", c: "#c3e6d6", s: "#93c5ae", w: "b-mint" },
  butter: { n: "Yellow", c: "#fbe3a3", s: "#e5c272", w: "b-but" },
  lilac: { n: "Lilac", c: "#dccff6", s: "#b6a3dd", w: "b-lilac" },
  apricot: { n: "Apricot", c: "#fbd3c4", s: "#e6a78e", w: "b-apri" }
};

const CODES = "af al dz ad ao ag ar am au at az bs bh bd bb by be bz bj bt bo ba bw br bn bg bf bi kh cm ca cv ky cf td cl cn co km cg cd ck cr ci hr cu cy cz dk dj dm do ec eg sv gq er ee sz et fo fj fi fr pf ga gm ge de gh gi gr gl gd gp gu gt gn gw gy ht hn hk hu is in id ir iq ie il it jm jp jo kz ke ki xk kw kg la lv lb ls lr ly li lt lu mo mg mw my mv ml mt mh mq mr mu mx fm md mc mn me ma mz mm na nr np nl nc nz ni ne ng kp mk no om pk pw ps pa pg py pe ph pl pt pr qa re ro ru rw kn lc vc ws sm st sa sn rs sc sl sg sk si sb so za kr ss es lk sd sr se ch sy tw tj tz th tl tg to tt tn tr tm tc tv ug ua ae gb us uy uz vu va ve vn ye zm zw".split(" ");
const COUNTRY = {};
{
  let dn = null;
  try { dn = new Intl.DisplayNames(["en"], { type: "region" }); } catch (e) { /* older phones show the code */ }
  for (const c of CODES) COUNTRY[c] = dn ? dn.of(c.toUpperCase()) : c.toUpperCase();
  Object.assign(COUNTRY, { hk: "Hong Kong", mo: "Macau", tr: "Turkey", mm: "Myanmar", ps: "Palestine" });
}
const COUNTRY_LIST = CODES.slice().sort((a, b) => COUNTRY[a].localeCompare(COUNTRY[b]));

const ICONS = {
  book: '<path d="M12 6c-2-1.5-5-2-9-1.5v14c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5v-14c-4-.5-7 0-9 1.5ZM12 6v14"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', up: '<path d="M12 19V6M6 11l6-6 6 6"/>', edit: '<path d="M5 19l1-4L16 5l3 3L9 18Z"/>',
  cam: '<path d="M4 8h4l2-3h4l2 3h4v11H4Z"/><circle cx="12" cy="13" r="3.5"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  pin: '<path d="M12 21C7 15 5 12 5 9a7 7 0 0114 0c0 3-2 6-7 12ZM9.5 9a2.5 2.5 0 105 0 2.5 2.5 0 10-5 0"/>',
  bowl: '<path d="M4 11h16c0 5-3 8-8 8s-8-3-8-8ZM9 7q-2-2 0-4M14 7q-2-2 0-4"/>',
  share: '<path d="M12 15V4M8 7l4-4 4 4M6 11H5v10h14V11h-1"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14q3.5 4 7 0M9 9.5v.5M15 9.5v.5"/>',
  rise: '<path d="M3 18h18M7 18a5 5 0 0110 0M12 6v3M4.5 11l2 1.5M19.5 11l-2 1.5"/>',
  moon: '<path d="M19 14.5A8 8 0 019.5 5 8 8 0 1019 14.5Z"/>',
  sun: '<path d="M8 12a4 4 0 108 0 4 4 0 10-8 0M12 3v2M12 19v2M3 12h2M19 12h2M5.5 5.5L7 7M17 17l1.5 1.5M18.5 5.5L17 7M7 17l-1.5 1.5"/>',
  cloud: '<path d="M7 18a4 4 0 010-8 5.5 5.5 0 0110.5 1.5A3.3 3.3 0 0117 18Z"/>',
  wind: '<path d="M3 9h11a3 3 0 10-3-3M3 13h15a3 3 0 11-3 3M3 17h7"/>',
  rain: '<path d="M7 14a4 4 0 010-7 5.5 5.5 0 0110.5 1A3.3 3.3 0 0117 14ZM8 18l-1 3M12.5 18l-1 3M17 18l-1 3"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/>'
};
const WEATHER = { sun: "Sunny", cloud: "Cloudy", wind: "Windy", rain: "Rainy", snow: "Snowy" };
