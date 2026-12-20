// Four 16x16 sprites per sheet. Each letter is one pixel, dots are transparent.
// Palettes go from edge to highlight (o i s m l p), then accent shades (f a h).
// Every sheet shares white, grey and brown (w g d).
const ballPlay = {
  palette: '211B42 A0542F ED722E FFAE30 FFDF4B FFF490 30645C 77CA47 D6FF76',
  pixels: `
......oooo...... ............oo.. ....oooooooo.... .......oo.......
....oowhhhoo.... ......oo...ohho. ...oppppppppo... ......ohho......
...ohhwhhhhho... ....oommo.ohhho. .ooolwlmlmlsooo. ......oaao......
..oahhwwhhhhao.. ...ommmmmohahoo. ommmllwllmlsmmmo .oo..ohllmo..oo.
.oaaahhwwhhahao. ..ommwwwmahahhho omoolwmllmlsoomo ollo.ohllmo.ollo
.ohhaahhwwwwwwo. .omwsssssfaahho. omoollmlmmlsoomo olmoohllmlmoolmo
ohahhahhhhhhhhao .omwswwwfaahoo.. osmollmmmmlsomso .omlhlmmmlmhmso.
ohaahaaaaaahhaao omwsswwifssmo... .osmmlmmmlssmso. .ollmlfaafmlmso.
ohaaaaaaaaahhaao omwswmiimwsmo... ..oossmmmsiioo.. .olmmlahhamllso.
oahaaaaaaaahhafo omwswmsmwssmo... ....oosmsooo.... ..ommlfaafmmso..
.oahawwwwaaaafo. .omwswwwswsmo... ......omo....... ..ommmlmlmlmso..
.oaawwaawwaaffo. .omwssssswsmo... .....ollsoo..... ..osssssssssso..
..owwaaaawwffo.. ..ommwwwmsmo.... ....ommllmso.... ..ollmllmllmso..
...offaaaawfo... ...osssssmo..... ...ollllllllo... ..ommmmmmmmmso..
....ooffffoo.... ....ooiioo...... ...osssssssio... ..osssssssssio..
......oooo...... ......oo........ ....oooooooo.... ...oooooooooo...
`
};

const distance = {
  palette: '18204C 3345A6 3879E2 3ACBF4 85F3FF D3FFFF A04D55 FF864F FFE370',
  pixels: `
....oooooooo.... .......oo....... .......o........ ..oo............
...oppppppppo... ......oddo...... ......opo....... .ohho...........
...olwllmlmso... ...oooodfooo.... .....owwpo...... .oaaoooooooo....
...ommmmmmsio... ..opppppppppo... .....opwpo...... .ossoppsssppoo..
....oiiiisso.... ..omlwwmmmlmloo. ....owwwwpo..... .omspppssspppso.
....oaaplmso.... ..omlmmmmmmmmlmo ...owwplwwso.... .omspppssspppso.
...ommsmlmso.... ..ommmmmmmlmlso. ...opmlslpso.... .omsssspppsssso.
...oaaplmsio.... ..osssssssssoo.. ..olmmsmmssso... .omsssspppsssso.
..ommmsmlmso.... ...oooodfoooo... ..ommlmsmmiso... .omsssopppsssso.
.oaaapmlmmso.... ..ohhhhhhhhhho.. .olmmlmsmmsiso.. .omsoo.ossoosso.
ollmmmlmmmso.... .oahaaaaahfaao.. .ommsmmmsmssso.. .omso...oo..oo..
owmmmlmmsmso.... ohaaaaaaaaaaao.. olmsmmsssssisio. .omso...........
osssssssssso.... .oaaaaaaaaaffo.. ommsssisiississo .omsoooo........
oiiiiioiiiio.... ..offfffffffo... osssisiiiiiiiiio .omslmmmo.......
ollmlmolmlmo.... ...oooodfooo.... .oooooooooooooo. ollmmsssmo......
.ooooo.oooo..... .......oo....... ................ .oooooooo.......
`
};

const affection = {
  palette: '3D183F 8E2465 D33977 FF6895 FF9AC4 FFDFED 98523F FFB949 FFF38E',
  pixels: `
................ ...oo..oo....... ....oo....oo.... ......ooo.......
...ooo....ooo... ..ommoommo...... ...ohho..ohho... ....oollloo.....
..ommmo..ommmo.. .omlmmmlmmo..... ..ohaphoohaaho.. ...ollpppmlo....
.omlllmoomlmlmo. omwwmmmlmmso.... ..ohaoafaaoaho.. ..olplllmlmso...
omlwwllmmlmlmmso omwmmmmmmsioooo. .oooaaahhaaaooo. ..opllaahlmso...
omlwlmmmmmmmmsso ommmmmmssoommooo olllpplhhlplllso ..ollhaaahmso...
omlmmmmmmmmmmsso .osmmmssohlmmlmo opllllaahllllmso ..omllaaammso...
ommmlmmmmmmmssso ..osmmsohhlmllso ommmmmaahmmmmsio ...ommallmso....
.osmmmmmmmmsssio ...ossohllwlmlso .oiiiiaaaiiiiio. ....osmssio.....
..osmmmmmssssio. ....oiohlmlmmsso .olmlmaahmmlmso. ...oamsoihao....
...osmmssssioo.. .....oomlmmmssio .olmlmaahmmlmso. ..oaaasoiaaao...
....osssssio.... ......oommsssio. .olmlmaahmmlmso. ..oahaaoaahaao..
.....oissio..... .......oossioo.. .omlmmaahmmmmso. .oaaaasooaaaao..
......oiio...... ........ooio.... .ommmmaaaaaamso. .oaaffsoofoaao..
.......oo....... .........oo..... .ossssaffssssio. .oafooo..o.oao..
................ ................ ..oooooooooooo.. ..oo........o...
`
};

const time = {
  palette: '241748 6740B1 9352EB B287FB D0ABFF EFDFFF C36A4E FFB74A FFF079',
  pixels: `
.......oo....... .......oo....... ....oo....oo.... .......o........
..o...oaao...o.. .....ooppo...... ...oiio..oiio... ......oho.......
.oao..oaao..oao. ....opplo...o... ..oomloooomloo.. .....ohaao......
..oao.oooo.oao.. ...olwlo...oho.. .ossmlssssmlsso. ......oafo......
...o.ohhhao.o... ..olwlo...ohhho. osmmlmmmlmmlmmso ......owwo......
....ohwwhhao.... ..oplmo....oho.. olllmlmlmlmlmmmo ....ooolmooo....
.ooohwahhhhaooo. .opllmo.....o... oiiiiiiiiiiiiiio ...oppmlmpppo...
oaaohahhhhaaoaao .ollmmo...oolo.. owwwpppppppppplo ..owpplllpwwpo..
oaaoahhhaaaaoaao .olmmso..olllo.. owpggpggpahaaplo .owwppwwpppwwmo.
.oooaahhaaafooo. .olmmsso..oloo.. owpggpggpahaaplo .opplppllllpplo.
....oaaaaafo.... ..ommsssoooolmo. owpppppppppppplo .omllmllllmlllo.
...o.oafffo.o... ..osmmsissssmo.. owpggpggpggpgglo .oaaaaaaaaaaafo.
..oao.oooo.oao.. ...ossmmmssso... owpggpggpggpgglo .ohhhhhhhhhhhao.
.oao..oaao..oao. ....osssssio.... .oppppppppppplo. .osssssssssssio.
..o...oaao...o.. .....oooooo..... .olllllllllllmo. olllpppppppppplo
.......oo....... ................ ..oooooooooooo.. .oooooooooooooo.
`
};

const explore = {
  palette: '12273F 156077 199C9D 21D4B5 6BFFCC CAFFDC B46B35 FFBB54 FFF38C',
  pixels: `
....o.....oo.... ......ooo....... .......o........ ......oooo......
...ohoo..ollo... .....oaaao...... ......oaoo...... ....oommmmoo....
..ohhmmoollaao.. ....oahhhao..... ......oaaao..... ...ommhhwwmlo...
.ohhhmmlllaaaao. ....oofffoo..... ......oaoo...... ..omhhhhhhmmmo..
ohhhhmmlmhaaaafo ...ollwwlllo.... .....omlao...... .omlhhhahmmlmso.
ohwwhmmlmhaaaafo ..olwlllllmlo... .....opmlo...... .olwwhhammllmso.
ohmaammaaahfhaho .olwmmimmimmo... ....olplmlo..... olllmaiammmllmso
omahammmahhhafho .olpmimmhaamlo.. ...olmlmmlmo.... ollsmmaamammaaso
ommhhimlhhfhfaho .olmmmihafmmlo.. ...olmlommlo.... omsmmmmaaaaamsso
omhhhiilhhhfahho .olmmpwaimlmso.. ..olmmioimmmo... ommmlaamaammssso
ohhffamllmahffho .olmppiiimmmso.. ..olmiioiimmo... .osmmlaammlmsso.
ohhahmmlllaaahho ..ompimmmimso... .olmmioooiimmo.. .osmmmaammmssio.
ohhaammlllaaahho ...ommmmmmmo.... .olmiioooiisso.. ..osimmammssio..
ohhhaommllooahho ....ossssso..... olmmioooooiisso. ...oissmmssio...
oaaho.omlo..ohao .....ooooo...... olllmmmmsssissso ....ooisssoo....
.ooo...oo....oo. ................ .oooooooooooooo. ......oooo......
`
};

const work = {
  palette: '3E1F3E 863D58 E56C5D FFA578 FFD2A0 FFEBD8 2A6A81 37C7BA B1FEE4',
  pixels: `
................ ................ ......o..o...... .......oo.......
........ooo..... ...ooooo........ .....omoomo..... ......ollo......
.......ommmo.... ..olllllo....... ....omoomo...... ......ollo......
......omooomo... .opppppllooooo.. .....oloolo..... .....olwwlo.....
..ooooomoooooo.. .olllmllmlllllo. ..oooooooooo.... .ooooolplmooooo.
.ollllllllllllo. .olmmmmmmmmmmso. .oppppppppppo... ollllllplmmmmmmo
ollwwpppppppplmo .olmsssssssssso. opliiiiiiiiipoo. .opwpppmlmmmmso.
olmlmmlmmlmmlmso .olwwwwppppppso. olddddddddddmllo ..olppmlmmmmso..
olisisissisisiso .oliiiiiiiiiiio. ollmllmlmlmlsimo ...olmlmmmmso...
olmlmmlmmlmmlmso .ollplpppppppppo ollmmhhhmhhmsomo ...ommlllmmso...
olisisissisisiso .olpllllllllllso ollmlaaaaaamsomo ...omlmllmmso...
olmippppppppimso .olmllllllllmso. .olmmmaaaamsssmo ..omlmmsmmmsso..
.oiiiiiiiiiiiio. .ommllllllmmso.. ..ommssaaasssoo. ..ommmsoommsso..
..oooooooooooo.. .osssssssssso... ..ossssssssioo.. ..omsoo..ossso..
................ ..oooooooooo.... .olllllllllllso. ..oso.....ooso..
................ ................ ..oooooooooooo.. ...o........o...
`
};

const sprites = {
  ball: [ballPlay, 0],
  target: [ballPlay, 1],
  trophy: [ballPlay, 2],
  crown: [ballPlay, 3],
  boot: [distance, 0],
  sign: [distance, 1],
  mountain: [distance, 2],
  flag: [distance, 3],
  heart: [affection, 0],
  doubleheart: [affection, 1],
  gift: [affection, 2],
  ribbon: [affection, 3],
  sun: [time, 0],
  moon: [time, 1],
  calendar: [time, 2],
  cake: [time, 3],
  map: [explore, 0],
  compass: [explore, 1],
  tent: [explore, 2],
  globe: [explore, 3],
  keyboard: [work, 0],
  folder: [work, 1],
  coffee: [work, 2],
  star: [work, 3]
} as const;

export type BadgeId = keyof typeof sprites;

// Keep shadows and highlights distinct even on hosts without SVG filters.
const lockedPalette =
  '373737 555555 757575 999999 B8B8B8 D2D2D2 646464 A6A6A6 C7C7C7 E5E5E5 898989 787878'.split(' ');

function drawBadge(id: BadgeId, unlocked: boolean) {
  const [sheet, column] = sprites[id];
  const palette = unlocked
    ? [...sheet.palette.split(' '), 'FFFFF3', '9989CD', 'CB8A56']
    : lockedPalette;
  const paths = new Map<string, string>();
  // Group adjacent pixels into horizontal runs, then combine runs of the same colour.
  sheet.pixels
    .trim()
    .split('\n')
    .forEach((row, y) => {
      const pixels = row.split(' ')[column];
      for (const { 0: run, index: x } of pixels.matchAll(/([^.])\1*/g)) {
        const fill = `#${palette['oismlpfahwgd'.indexOf(run[0])]}`;
        const rect = `M${x} ${y}h${run.length}v1H${x}z`;
        paths.set(fill, (paths.get(fill) ?? '') + rect);
      }
    });
  const layers = Array.from(paths, ([fill, d]) => ({ fill, d }));
  const markup = layers.map(({ fill, d }) => `<path fill="${fill}" d="${d}"/>`).join('');
  return {
    layers,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${markup}</svg>`
  };
}

const cache = new Map<string, ReturnType<typeof drawBadge>>();

export function badgeArtwork(id: BadgeId, unlocked = true) {
  const key = unlocked ? id : `locked:${id}`;
  let art = cache.get(key);
  if (!art) {
    art = drawBadge(id, unlocked);
    cache.set(key, art);
  }
  return art;
}
