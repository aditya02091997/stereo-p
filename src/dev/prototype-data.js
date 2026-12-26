// Made-up songs and covers from design/source/engine.js, for the fake Spotify only.
/* oxlint-disable */
const R=(x,y,w,h,f,r=0,t='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}"${r?` rx="${r}"`:''} fill="${f}"${t?' '+t:''}/>`;
const C=(x,y,r,f,t='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${t?' '+t:''}/>`;
const P=(d,f,t='')=>`<path d="${d}" fill="${f}"${t?' '+t:''}/>`;
const L=(d,s,w=2,t='')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${t?' '+t:''}/>`;
export const SONGS=[{"n": "Saffron Sky", "a": "Asha Verma", "y": 1968, "len": 221, "c": "saffron"},
{"n": "Kites", "a": "Kabir Sen, Mira Rao", "y": 1972, "len": 256, "c": "kites"},
{"n": "Late Train Home", "a": "The Night Buses", "y": 1986, "len": 207, "c": "train"},
{"n": "Slow Ferry", "a": "Asha Verma", "y": 1983, "len": 242, "c": "ferry"},
{"n": "Paper Lanterns", "a": "Kabir Sen, Mira Rao", "y": 1994, "len": 214, "c": "lanterns"},
{"n": "Rooftop Radio", "a": "The Night Buses", "y": 1998, "len": 249, "c": "radio"},
{"n": "Marine Drive, 2 AM", "a": "Kabir Sen, Mira Rao", "y": 2006, "len": 235, "c": "marine"},
{"n": "Blue Umbrella", "a": "Asha Verma", "y": 2003, "len": 218, "c": "umbrella"},
{"n": "Monsoon Window", "a": "Asha Verma", "y": 2021, "len": 200, "c": "window"},
{"n": "Second Cup", "a": "The Night Buses", "y": 2014, "len": 228, "c": "cup"},
{"n": "Mango Season", "a": "Asha Verma", "y": 1968, "len": 233, "c": "saffron"},
{"n": "Terrace Evenings", "a": "Asha Verma", "y": 1968, "len": 264, "c": "saffron"},
{"n": "Blue String", "a": "Kabir Sen, Mira Rao", "y": 1972, "len": 198, "c": "kites"},
{"n": "Letters You Never Sent Back", "a": "The Night Buses", "y": 1986, "len": 251, "c": "train"},
{"n": "Platform Four", "a": "The Night Buses", "y": 1986, "len": 189, "c": "train"},
{"n": "Far Shore", "a": "Asha Verma", "y": 1983, "len": 226, "c": "ferry"},
{"n": "River Lights", "a": "Kabir Sen, Mira Rao", "y": 1994, "len": 245, "c": "lanterns"},
{"n": "Static and Stars", "a": "The Night Buses", "y": 1998, "len": 212, "c": "radio"},
{"n": "Sea Link", "a": "Kabir Sen, Mira Rao", "y": 2006, "len": 240, "c": "marine"},
{"n": "Puddles", "a": "Asha Verma", "y": 2003, "len": 184, "c": "umbrella"},
{"n": "Half-Open Shutters", "a": "Asha Verma", "y": 2021, "len": 217, "c": "window"},
{"n": "Slow Drizzle", "a": "Asha Verma", "y": 2021, "len": 205, "c": "window"},
{"n": "Corner Table", "a": "The Night Buses", "y": 2014, "len": 231, "c": "cup"},
{"n": "Courtyard Take", "a": "Asha Verma", "y": null, "len": 193, "c": "courtyard"}];
export const COVER={
 sample:()=>R(0,0,300,300,'#F4EFE6')+C(150,150,96,'#D9CDBB')+C(150,150,34,'#F4EFE6'),
 courtyard:()=>R(0,0,300,300,'#E9B7A0')+R(0,0,300,90,'#CF7D67')+[0,1,2].map(i=>P(`M${24+i*88} 220V${120}a38 38 0 0 1 76 0V220z`,i==1?'#FFF1D6':'#8E4A48')).join('')+R(0,220,300,80,'#F6DCC4')+[0,1,2,3,4,5].map(i=>L(`M${150+(i-2.500)*20} 220L${150+(i-2.500)*58} 300`,'#D9A48C',2)).join('')+C(150,176,20,'#3F7A5A')+R(143,192,14,28,'#B4553F',2),
 marine:()=>R(0,0,300,300,'#101B3B')+R(0,186,300,114,'#1B2C5A')+C(32,172,5.5,'#FFF3CF')+R(30,196,4,20,'#4A6296',2)+C(36,151,5.5,'#FFD98A')+R(34,205,4,29,'#4A6296',2)+C(45,132,5.5,'#FFD98A')+R(43,214,4,38,'#4A6296',2)+C(59,115,5.5,'#FFF3CF')+R(57,223,4,47,'#4A6296',2)+C(76,100,5.5,'#FFD98A')+R(74,196,4,56,'#4A6296',2)+C(96,89,5.5,'#FFD98A')+R(94,205,4,20,'#4A6296',2)+C(119,81,5.5,'#FFF3CF')+R(117,214,4,29,'#4A6296',2)+C(143,78,5.5,'#FFD98A')+R(141,223,4,38,'#4A6296',2)+C(168,79,5.5,'#FFD98A')+R(166,196,4,47,'#4A6296',2)+C(191,84,5.5,'#FFF3CF')+R(189,205,4,56,'#4A6296',2)+C(213,94,5.5,'#FFD98A')+R(211,214,4,20,'#4A6296',2)+C(232,106,5.5,'#FFD98A')+R(230,223,4,29,'#4A6296',2)+C(248,122,5.5,'#FFF3CF')+R(246,196,4,38,'#4A6296',2)+C(259,141,5.5,'#FFD98A')+R(257,205,4,47,'#4A6296',2)+C(266,160,5.5,'#FFD98A')+R(264,214,4,56,'#4A6296',2),
 umbrella:()=>R(0,0,300,300,'#F4EFE6')+R(0,236,300,64,'#D9CDBB')+P('M36 158a114 114 0 0 1 228 0z','#2F6FD0')+P('M93 158a57 114 0 0 1 114 0z','#5A96EA')+P('M36 159a28.500 20 0 0 1 57 0zM93 159a28.500 20 0 0 1 57 0zM150 159a28.500 20 0 0 1 57 0zM207 159a28.500 20 0 0 1 57 0z','#F4EFE6')+R(147,34,6,14,'#23395F',2)+R(147,140,6,96,'#23395F')+P('M147 234h6a12 12 0 0 0 24 0h6a18 18 0 0 1-36 0z','#23395F'),
 window:()=>R(0,0,300,300,'#1F5F66')+R(48,36,204,216,'#0F3E47',8)+R(56,44,90,96,'#2F8088')+R(154,44,90,96,'#3A8F94')+R(56,148,90,96,'#3A8F94')+R(154,148,90,96,'#2F8088')+[[70,70],[110,110],[80,190],[125,215],[185,80],[225,120],[180,190],[230,215],[205,165],[95,150]].map(([x,y])=>P(`M${x} ${y}l8 -26 5 2 -8 26z`,'#BFE3DF')).join('')+R(36,250,228,14,'#F2C9A1',4),
 train:()=>R(0,0,300,300,'#1E2A52')+C(222,72,34,'#F6E7C1')+C(208,64,30,'#1E2A52')+R(0,132,300,96,'#D3526B')+R(0,212,300,16,'#A93A55')+[0,1,2,3,4].map(a=>R(18+a*58,158,42,40,a==3?'#FF9E7A':'#FFD778',6)).join('')+R(0,244,300,8,'#8E9BC9')+R(0,268,300,5,'#53619A'),
 lanterns:()=>R(0,0,300,300,'#4B2A5C')+R(88,0,3,60,'#C9A6D9')+R(183,0,3,112,'#C9A6D9')+R(246,0,3,34,'#C9A6D9')+'<ellipse cx="89" cy="108" rx="48" ry="52" fill="#FF9F5A"/><ellipse cx="89" cy="108" rx="22" ry="52" fill="#FFC27F"/><ellipse cx="184" cy="176" rx="62" ry="66" fill="#F36F6B"/><ellipse cx="184" cy="176" rx="29" ry="66" fill="#FFA08F"/><ellipse cx="247" cy="64" rx="30" ry="33" fill="#FFD36B"/>'+R(74,158,30,8,'#FFE3B0')+R(164,240,40,9,'#FFE3B0'),
 saffron:()=>R(0,0,300,300,'#F7B23B')+P('M20 190a130 130 0 0 1 260 0z','#F58A2E')+P('M52 190a98 98 0 0 1 196 0z','#E85D2C')+P('M86 190a64 64 0 0 1 128 0z','#FFE6A6')+R(0,190,300,110,'#7E2340')+R(40,212,220,9,'#E85D2C',4)+R(76,236,148,9,'#F58A2E',4)+R(110,260,80,9,'#F7B23B',4),
 cup:()=>R(0,0,300,300,'#EADCC6')+C(150,150,116,'#FFFFFF')+C(150,150,96,'#D9C7AC')+C(150,150,78,'#FFFFFF')+C(150,150,64,'#6E3F27')+C(134,136,30,'#8F5A3B')+R(214,140,60,20,'#FFFFFF',10),
 ferry:()=>R(0,0,300,300,'#BFE0D0')+C(76,78,30,'#FFF6D8')+R(120,116,96,26,'#FFFFFF',4)+R(150,88,22,30,'#E2654A')+P('M80 142h172l-24 40H104z','#2C4A52')+P('M0 176q37 -22 75 0t75 0t75 0t75 0V300H0z','#5BA58F')+P('M0 220q37 -22 75 0t75 0t75 0t75 0V300H0z','#3B8272')+P('M0 262q37 -20 75 0t75 0t75 0t75 0V300H0z','#256256'),
 radio:()=>R(0,0,300,300,'#F07F68')+C(150,92,76,'#F69C82')+C(150,92,50,'#FBBDA2')+C(150,92,24,'#FFE9D2')+P('M146 92h8l22 128h-52z','#3A2140')+R(0,214,120,86,'#5A3157')+R(108,220,110,80,'#3A2140')+R(206,190,94,110,'#5A3157')+[[130,242],[164,242],[230,214],[30,240]].map(([x,y])=>R(x,y,18,20,'#FFD36B')).join(''),
 kites:()=>R(0,0,300,300,'#8FC7EE')+P('M92 40L150 110 92 196 34 110z','#F2577A')+P('M92 40L150 110H34z','#FF8FA6')+P('M212 128L254 180 212 246 170 180z','#FFD45C')+P('M212 128L254 180H170z','#FFE79A')+P('M236 30L262 62 236 102 210 62z','#6A4FB3')+P('M88 196h8l-4 80zM208 246h8l-6 50z','#FFFFFF')};
