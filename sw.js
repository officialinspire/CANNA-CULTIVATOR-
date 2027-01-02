// Keeps one whole release of the game on the device, so it opens and plays offline.
//
// Each release is a pack: every file the game loads, with its SHA-256 and its size. A new pack downloads into
// its own cache beside the one in use, and nothing in it is used until all of it has arrived and
// matched. The running release keeps answering until the player accepts the update, or closes the
// game. The list below is written by tools/build-pack.mjs; run that after changing any game file.

// PACK START
const VERSION = '846df31047';
const PACK = {
    'assets/audio/achievement.mp3': ['9c0633b81642b409f08c9c04a77a8bc40f87a4b876b9deac71e661dee285b4df', 15717],
    'assets/audio/blizzard.mp3': ['cd143731e3c9b337a8f7bc10b49dba385a1c1f85877a97b540352462a9f4bf64', 132537],
    'assets/audio/cardoor.mp3': ['2d34b24e86ddd8a9de51fead871bcefc6a9a6b56da23630e50f1ab2559d180de', 8194],
    'assets/audio/carton.mp3': ['47cb42c951db4a67433e4b02ad819d6c1ca9f7869f78e9fc5f4579b260cee001', 7358],
    'assets/audio/chirp.mp3': ['75624c569a5fb9c4d1fe559ba281586f0db027861066ef0ded19be04842a1404', 3988],
    'assets/audio/click.mp3': ['75c12cd288f6ec25e2f0581109fbfd74e92984d4327aadf0fcff19fd863b1e2b', 854],
    'assets/audio/close.mp3': ['6e0c29707f88fc5db4c6d566e0bbd0969ccb41c1bfff524fc5d0b36729be07c7', 1481],
    'assets/audio/confirm.mp3': ['881f689405f90f7dae3e7fee26b4ead7220c5155b596a2cded5dee570c7bf8e7', 2264],
    'assets/audio/contract.mp3': ['30b09c5bda7361088f5dfb7ca8819943d99272e041a414a365a29943508986af', 5477],
    'assets/audio/crickets.mp3': ['285e49f6c93d39110e00bf40447bd5c9c81b2df786f70d2387103c384b683501', 68589],
    'assets/audio/dossier.mp3': ['8ced52366948d3fbc5eb27d97593eb579a605fc959796590c600ced19be7b2e1', 4641],
    'assets/audio/dove.mp3': ['a57673dd14e9291a4cd1071ed869a435dfb6da18bc56620e962b1ed8c5328adc', 34943],
    'assets/audio/fan.mp3': ['3db502bb0bf91fae9bf89badfe2be8d0db756aa2a8723cf53cc71994ef570b4c', 51479],
    'assets/audio/field.mp3': ['6f43440e95b933e9cd24499170d5ebef124809a1b9f61f02c985516e74f89a62', 164510],
    'assets/audio/fill.mp3': ['2e06ffe3540b38a743f85914c7fd4d7cc29fb430258717125c858967b74b7597', 14463],
    'assets/audio/granules.mp3': ['8d532a6c920aae167f59e3b35b4ec0a94d9fd409912f2c57becf544fc4b162bd', 5268],
    'assets/audio/grass.mp3': ['291bf0b73de0cb3707fc13c7d1c48f4e7b4d365e5e12cb257168a75002e2bff4', 34107],
    'assets/audio/gravel.mp3': ['a31a9a4ac6c98dd8e4856483f9f33af61360aed3cac2128e006d1567ed1d68e8', 12582],
    'assets/audio/ice.mp3': ['c1070c7f7c89fc49f23dfd0684362c1e12aa52caa9e648d5f4870f090db84b15', 14254],
    'assets/audio/impact.mp3': ['22de4d036945bd5f913c2547794b4c85796d480f907a76b69b548d2c1ae5eb2f', 19688],
    'assets/audio/lab.mp3': ['36a01c6be728c0d47bdc7a728591b6e76f5d5f438e6ef342de58819978525ee1', 2421],
    'assets/audio/mix.mp3': ['eff8934fb4f50e9ae34621865892c0faebecce342329e3da2944e19540375902', 6104],
    'assets/audio/notice.mp3': ['9cb6e1ad57c5c2a0ea34a490a9d8262b92d11385a803423e8a81cfb323afa41e', 3988],
    'assets/audio/paws.mp3': ['5f54470f16626a50d983464fda35bba007fa03c5fe9d2856dd856696654d1a57', 7123],
    'assets/audio/purr.mp3': ['d15bf005f5d9c4a683d8b98bdf65d2d5c0ae0cbfbba14c25e336455fb2386ba5', 22013],
    'assets/audio/rain.mp3': ['5546e16b0ee52c7527699eb50cde9d5f995a01de091de106e0b56b239cd2d27d', 125694],
    'assets/audio/reject.mp3': ['2299e48d7f13d3260737b5842caed44b4a9a77a2038afde7c72306a6bd33e7fd', 3048],
    'assets/audio/rooster.mp3': ['9305e4444ba18a8c8d23397e2d166602aec95f2e15e0503d45888d754fbe69ff', 28883],
    'assets/audio/rustle.mp3': ['efd18349111fac716108a696ab7517705374d9a77fdc98befbff949761f8bfa9', 5869],
    'assets/audio/sale.mp3': ['946c94fffef2b41a1a923f2990c8c02f1d11f8d114e96e49c9fefbf106fcba7f', 9030],
    'assets/audio/scoop.mp3': ['032162fa5b4c3f7428501c521b0ed74ca508941ab6d04ba79d4858b66f4b6426', 5059],
    'assets/audio/snip.mp3': ['3f16ca5460d8a0e28f8f218f52f67e19347ea91f8e7490c4a8959db026aafe29', 5477],
    'assets/audio/songbirds.mp3': ['f1dae87597fa013240d0378191d6f9ae77461a99427c18be35b4865b70a77a12', 25330],
    'assets/audio/spray.mp3': ['97dad2d6fd2e736058090425686e1ff18420b8edacced9b78960bf67fad359fa', 6313],
    'assets/audio/tab.mp3': ['704440e65e20976f319cb264393d81b070be535c7da0a4d0a5a1c69c7112bdb2', 854],
    'assets/audio/vent.mp3': ['ff166ec5107f41d0b80afff611fd26c0f829b097b211412e2c0dea9384a6606a', 52497],
    'assets/audio/water.mp3': ['16663c1e24b2b8bc673a59b8212157b7fbe6ff6c67229625d000cfd833ca1d72', 9030],
    'assets/canna-art/achievements/canna-achievements-atlas.webp': ['204c7cfbd014249f7641e225051bac7b7f75ea69a8880c15c814eb484ba10563', 356772],
    'assets/canna-art/manifest.json': ['5c24212ce17c59be85d0be7863fc65a007d2952443d11f106d86ec171669493f', 9713],
    'assets/canna-art/menu/canna-menu-farm.webp': ['55ac49c06ff612781495a08aacbe4b9471bd45dbcf4c808092efa9a14a860602', 184718],
    'assets/canna-art/plant/canna-plant-fx-atlas.webp': ['75d68bc7fef97f439f642aef6b0b4eab61329bc19655a7a958080b05182d1488', 171562],
    'assets/canna-art/story/black-spruce-prologue.webp': ['f192cf6e0fb1a455f9f1d280da04b21c2507cf21e74062d3b79b2d30adbfe43a', 396534],
    'assets/canna-art/story/black-spruce-story-menu.webp': ['1adb4a536f57b07900d708fa2869bb3f53cb5e507aaebe720e471fc96d0b2ecb', 355084],
    'assets/canna-art/story/deer-and-meteor-atlas.webp': ['d8dc5663848d1372b860a72d7adf81b52bc164aa232c34422dcb3b53ebd6c73a', 181186],
    'assets/canna-art/story/earl-cornbread.webp': ['bb148001d1efb3a787ed0cf102cdb746da1fd961bca281b1f35e3ce6552ee9bd', 145372],
    'assets/canna-art/story/epilogue-cards.webp': ['b35469686a7d43acd586d1b28a9d83e4084ee1fa8275cdd8e751c9e06a6ac0eb', 165826],
    'assets/canna-art/story/evidence-cards.webp': ['ee6d59e17dd505f68f11f01780fbd69f42cda586096fc123fbec4b1ce93aea81', 179240],
    'assets/canna-art/story/expressions/boxes.webp': ['c62fb76444f23dc9a058fab3e2b51aaaac012a260e12da112e0291f990c9a630', 207424],
    'assets/canna-art/story/expressions/darnell.webp': ['d09f8b56c7aab1ef38fcf1d609e1fcc123d8612b31d889c040891251ebee17cc', 205688],
    'assets/canna-art/story/expressions/earl.webp': ['82bfb8bdcde05f07e9dcde4b12a283a5c6c5c60e48fc215be1a6ddc43461a635', 318256],
    'assets/canna-art/story/expressions/hand.webp': ['1862f6cb9c789a7d5f0a8acdf726a49f777de2761e3bb35ae93d82988e2397e0', 252688],
    'assets/canna-art/story/expressions/june.webp': ['f2ee90a8972bde92f64693d70539ba712c0efa240046b7be821314914fc7e152', 265086],
    'assets/canna-art/story/expressions/kid.webp': ['110711d99c49470ff9630824f894588d5c19db8afc9e8c7c7ae666d4e2a8b808', 218078],
    'assets/canna-art/story/expressions/lamps.webp': ['31456b6f7ab3c2775c3a251f10a1a40f7714da3372358faff7ea9246edb8277d', 223618],
    'assets/canna-art/story/expressions/marty.webp': ['3643ef3b1bcf24c48fd6287cb71f963e2d4b859861b58bfe7f5e3f2909c9acbb', 238664],
    'assets/canna-art/story/expressions/mrs-gray.webp': ['b9e30617ea9248db6b67dd3d86b3dc28493a8cd50faa1366428abd1c5da67019', 177808],
    'assets/canna-art/story/expressions/nina.webp': ['d265727cc24a96820645c1be43cac2a44ee74debb0070916182e02e58b56011c', 221734],
    'assets/canna-art/story/expressions/qiao.webp': ['c850c59d80eff4eb197ff54a7020bf17c2e9e14e3a826da5176438b66b70bdec', 201406],
    'assets/canna-art/story/expressions/sunny.webp': ['befead439298f2a852cf38e3036a91193c6845f07195f9a98bbe59ee978e2e88', 289640],
    'assets/canna-art/story/expressions/trent.webp': ['8d1f3af82302b9ddf536ba129f2e386582dacc08d8045fce3c40d61b6a372eb5', 264142],
    'assets/canna-art/story/half-price-box-cards.webp': ['ce189da82a517a58ce727524cf2a8c078c3e37bc4ecd627fcbfd3e9d05f1eef0', 318102],
    'assets/canna-art/story/market-regulars-extra.webp': ['7572dc6921f548d9d3162247e32807fb58c46eaba97e303d27b9cc3d1bfcac5c', 116922],
    'assets/canna-art/story/market-regulars.webp': ['08f974540f72530b6d2d7efceeda44b4f3232f2840c39b3915e2dfe4f111e00d', 198988],
    'assets/canna-art/story/meteor-haze-card.webp': ['460160278cf827473defd7ff1d3cd91ac7994396503b9406ebc05ce887b1cd95', 294690],
    'assets/canna-art/story/meteor-night-cards.webp': ['7ee8042948315ec32d1d6f21e2ec7f422e675aa4fa2e849a7ffc27eccf3b697f', 343078],
    'assets/canna-art/story/mrs-gray-backwoods.webp': ['30021dc04cfd0822b29d8bccc311e88b19cf2ff2671cea362521c4afb5a5cf39', 73124],
    'assets/canna-art/story/story-icons-atlas.webp': ['6dc67358c516ecbb40772858c8df81e71e2915d77fe3dcdc32f7bf7019cc7aea', 53074],
    'assets/canna-art/story/third-wave-reveal-cards.webp': ['bb1fff65f1700fc086f1f72550afbc860788976d2c5027b8cdea07107ee85020', 430118],
    'assets/canna-art/story/third-wave-warehouse.webp': ['8804c44ff4223c438604df6d2e4a2320430569a897f94be2220299c8dbb77a82', 171606],
    'assets/canna-art/strains/ak-47-badge.webp': ['e88208aa651f07a651c345f554b85d1f541473408be945cb93fd928037022b80', 6478],
    'assets/canna-art/strains/ak-47-card.webp': ['90dd153cde095af1bfd529646a86e9a965ae2fe15ca67b50dc680626b8bc7286', 34728],
    'assets/canna-art/strains/alaskan-ice-badge.webp': ['752dcc7cdf90dcf62d698ccb45db4bb79dad255ac53dbb9c99ce9fe12ff4a2ff', 6710],
    'assets/canna-art/strains/alaskan-ice-card.webp': ['ccc19d4df939146f3b8c45426621eee1673162396a822aae1f8b6b3f1a9ffe27', 36392],
    'assets/canna-art/strains/apple-fritter-badge.webp': ['391ef3cf428684cac8405f4a925f52ffcccacf3436eb27c11a893f1f6bb032ee', 6616],
    'assets/canna-art/strains/apple-fritter-card.webp': ['95f22e72c855bbf3112a7c36cfd0e18ab5be55b7f6f55d50e9a9354c82226a1c', 35834],
    'assets/canna-art/strains/biscotti-badge.webp': ['de9d3034b13b772fba36031954fdec33b4bfe4acccb671dce24c283d75237ed6', 6308],
    'assets/canna-art/strains/biscotti-card.webp': ['874e985e959a0508ae5ee04a148555c57a21ae8bbccca54238c82cceef1a3b76', 35116],
    'assets/canna-art/strains/blue-dream-badge.webp': ['7bd89fcdb6abadafc84161b0af3d22b99d31fd0be4cb96e82738affe9232054b', 6442],
    'assets/canna-art/strains/blue-dream-card.webp': ['5c093037fcf635e8b5c936c358956e22a01e187fd6a5b42ef1316eebbbef2077', 33514],
    'assets/canna-art/strains/bruce-banner-badge.webp': ['298f5dbff27e8cc1e903b58d4f597c49bc541de6245c5cf872afcc567b39da80', 7674],
    'assets/canna-art/strains/bruce-banner-card.webp': ['5652e36c43dd0d89223b868fe6445b2ea7b4f64b8c2992e07f1933d69793b04d', 36774],
    'assets/canna-art/strains/canna-gold-badge.webp': ['3a716531bd4178cb0bef6ec892a773863c02be7533ff8cc4a094333557965298', 6928],
    'assets/canna-art/strains/canna-gold-card.webp': ['2fc99573aed7de718358acecaa346c38f3d2d02b7ea32433a7f75fada51d2e07', 36172],
    'assets/canna-art/strains/chemdog-badge.webp': ['0b8f84253cc417c61ffbd66621ae5f63fbb3319a099ebc108bc607bf8bdba483', 5482],
    'assets/canna-art/strains/chemdog-card.webp': ['250095728ad076c341a25a5a4515f2011a5186cb51f9bc56d4abad1d07c8ebe8', 35944],
    'assets/canna-art/strains/do-si-dos-badge.webp': ['00c36b2d2f0593a3865d45a37b5bf7c39ab7b824f5fd745921dad161a555fd8b', 6332],
    'assets/canna-art/strains/do-si-dos-card.webp': ['9c1973d0ad999f08a7e1ddd5c7f09ca918bfd29a06115526ce55def1b7bf194c', 35166],
    'assets/canna-art/strains/durban-poison-badge.webp': ['0071e59c9887cbb7f7f0e4527be2c7767a322a6beee64796e72ecefbbff73f04', 5986],
    'assets/canna-art/strains/durban-poison-card.webp': ['185ab6f81515ec37558b6d0182cdada5f57897f4967d65e0c30d14ee80c7f515', 34780],
    'assets/canna-art/strains/forbidden-fruit-badge.webp': ['ffd78d05e40fb26b5e215318b427d30e0c58cd76d05dd22fcafd62c630d22645', 6516],
    'assets/canna-art/strains/forbidden-fruit-card.webp': ['532a520c4a683ce2791e836eb6451f9e3522dc66881a8a163ba0f7e33cef7090', 33402],
    'assets/canna-art/strains/gelato-badge.webp': ['64c14f3be57ec93cf8998137b4ae6e060ad01032c9fdacfae97272f401ba81aa', 6966],
    'assets/canna-art/strains/gelato-card.webp': ['382bd9bd70764a7b115fec253b4809324ee7808791b745b344da48b9c79c28a4', 35814],
    'assets/canna-art/strains/gelatti-badge.webp': ['484fbb9da42b19d81da40e1f513798fef26053df84f2fc35e2c9666d5da3aadc', 6836],
    'assets/canna-art/strains/gelatti-card.webp': ['245d5b60b6d35d7a00efd0d00369684f29a8a08dc9183a988536b93ffdef98ca', 36924],
    'assets/canna-art/strains/girl-scout-cookies-badge.webp': ['7bd42b17558b2f4a5b6f7058e90d31757f2834b59e09cd8ad8bda79d5eb303ac', 6860],
    'assets/canna-art/strains/girl-scout-cookies-card.webp': ['bb4245c918879e85423fa0ca2588104e00bc122c82237cc8feb77b2946011b69', 35724],
    'assets/canna-art/strains/godfather-og-badge.webp': ['d94b729e7e536c07bbb342c92ba8a678c8edb60fca02bbbfd1804bdd82d1266a', 6510],
    'assets/canna-art/strains/godfather-og-card.webp': ['08a3cde713cec5abcb8bee62f4a5a87ce3aa030bcae7ae4d5cfa28ae1e4853c8', 34762],
    'assets/canna-art/strains/gorilla-glue-4-badge.webp': ['7f0e95aadfecaa8c2b00cd577d75b86a7abd6128ce8cc8ae485b0843a4f6224e', 7136],
    'assets/canna-art/strains/gorilla-glue-4-card.webp': ['dedaf45f6c88a10eeadf358f17f43fe52db75f61c7bd6fa3e48105b5a28f1bf9', 37194],
    'assets/canna-art/strains/granddaddy-purple-badge.webp': ['00128ca413ad67a6418d5a210dfa69340672e2a39320e379c358646b3a24498d', 5750],
    'assets/canna-art/strains/granddaddy-purple-card.webp': ['55537fa37d221ba3b8fa5fe76955899227718a9452bbf6996188add2ed877394', 32292],
    'assets/canna-art/strains/green-crack-badge.webp': ['fa74895265ff778a3c7400258cc4ef57d100e156726a7c01bb295ee25ca53315', 6246],
    'assets/canna-art/strains/green-crack-card.webp': ['69d573d5503fcb29d133e3be20f3e3e305e2b40a6930bf639987438415646fbb', 36164],
    'assets/canna-art/strains/ice-cream-cake-badge.webp': ['5bdcc0dced696454bc5fb45bbc9282a38284573440bf8e7ee143e74f70fc2037', 7108],
    'assets/canna-art/strains/ice-cream-cake-card.webp': ['caa518d4fd4285e1194cb40adc5e282d8e0b4278507317fbbfcaa8143af18f62', 36342],
    'assets/canna-art/strains/jack-herer-badge.webp': ['f02d93f993a5309500df172afe609136f9a2900182f0a6aefa0fda7e5c50f10d', 7756],
    'assets/canna-art/strains/jack-herer-card.webp': ['a67f17026c91ab7cbdcc3702c20ee204afc943c76ddb47b78d91bc2907bf531f', 37140],
    'assets/canna-art/strains/london-pound-cake-badge.webp': ['88ca3ce129a5a6727f60536a03df603c2f74264782013bdc20ec16e092575d52', 6204],
    'assets/canna-art/strains/london-pound-cake-card.webp': ['fdd51310d60d27394063c408448a3b70bd79614c61b558564866270f30adc720', 35648],
    'assets/canna-art/strains/mac-miracle-alien-cookies-badge.webp': ['5477527d781f73a5aea7f041511d84cf55f45335cb12d48699ac66aabd97933b', 5780],
    'assets/canna-art/strains/mac-miracle-alien-cookies-card.webp': ['ee43905c3329b2f2e0fb016788cf1824272f43fb4d1fa1435496bc508b152b8b', 36048],
    'assets/canna-art/strains/meteor-haze-badge.webp': ['96acf7def8cf8540417dc800d738877bce6b05de202ea2d6cea80da1ddcb7e08', 7048],
    'assets/canna-art/strains/mimosa-badge.webp': ['b002e3afd19dbd1b924a50123f2d667ed94f5e5496d390d04eeb95b92ffbbc8f', 6918],
    'assets/canna-art/strains/mimosa-card.webp': ['610dd2eaadb52c26be70388164d588282930c6b46d5a954239a1afa4b5ec1d68', 36122],
    'assets/canna-art/strains/northern-lights-badge.webp': ['5e5c4e598434f117d0df8ebc7d0446e40300887d2d3819055a027db9b47a9184', 6434],
    'assets/canna-art/strains/northern-lights-card.webp': ['58e8b8341e7a08ff271bf4665e9e0e59704e302739032eadc4c2616b5592444e', 32808],
    'assets/canna-art/strains/og-kush-badge.webp': ['04ebe2e01c8f6631f7c8ea29b69c826d619c4f8bd29279303cf023823b558e50', 7560],
    'assets/canna-art/strains/og-kush-card.webp': ['e127a373087785c5ed21d20f0257e46e752c7ecdd9dddbc49d8e692356a3aa2c', 35858],
    'assets/canna-art/strains/pineapple-express-badge.webp': ['b3963566211486be5ad51321557f9dddd12ab9850436edcb985ad63ac3c90490', 7032],
    'assets/canna-art/strains/pineapple-express-card.webp': ['c8d9d811a3489932a7f1e4964ad893441d65b9544db883d50364f8ce0e984f1a', 35540],
    'assets/canna-art/strains/pink-rozay-badge.webp': ['8acbaed4bb1d9bc165e4f1901aced011911e040c8bc62ed8a56029a6d7cdb270', 6530],
    'assets/canna-art/strains/pink-rozay-card.webp': ['ae17dfdb8c782bb603a76c5b0a85fccd6b669fdcd9681ecfda1bd50c5629315c', 35836],
    'assets/canna-art/strains/purple-haze-badge.webp': ['c5a481cde1a7b3ceeb41c2d2b141eccc107e88c34a52783ca5475e92b1445ef0', 6554],
    'assets/canna-art/strains/purple-haze-card.webp': ['c50f1c0fe9ff4069d109934bff722d660e9197a7c831446e060137399d2d649c', 34828],
    'assets/canna-art/strains/runtz-badge.webp': ['0eda2b105df79d939cda6141876516d3772a2fbed2de741b6f9e604a5963a5de', 6636],
    'assets/canna-art/strains/runtz-card.webp': ['46d2ec646096600a7bb6c3858e6c67795fca7aba5789e3f11c64d11c3b521d48', 35624],
    'assets/canna-art/strains/sour-diesel-badge.webp': ['2c240b6d33ef92bfb1bca63965cbfc5e0f70a5bfa013c08f097e8ec3de0e34cc', 5596],
    'assets/canna-art/strains/sour-diesel-card.webp': ['451a3cc04ddb4bff65f41c58272ff5b54af4a2185806557e9e1e87c500172aac', 34850],
    'assets/canna-art/strains/strawberry-cough-badge.webp': ['e0405a8c429bf16e50c6f2b3e0973b03258f6d1b67cb37591e338b145be001e3', 6104],
    'assets/canna-art/strains/strawberry-cough-card.webp': ['c52794938c82aef6e3a72915c94c12a872ce3a95d7f4a9a73f640421a3a0d272', 36808],
    'assets/canna-art/strains/sunset-sherbet-badge.webp': ['a61947bdb0e0e515864aeb38fbd98481c2da78ac0362f16e1a97115b2ee8f0ba', 6596],
    'assets/canna-art/strains/sunset-sherbet-card.webp': ['157d22d91c8e5b9e09ad9644f6e954d581d337996c70e9a49cc7ff9ab0a64804', 33394],
    'assets/canna-art/strains/tangie-badge.webp': ['2d135eddc9b1f67519457dd4f707c6365835f77aacefd19c7416f61949f385ef', 7886],
    'assets/canna-art/strains/tangie-card.webp': ['900c4f134bc12cdae572b02fe2621e0fd069d9c4bd47f019807dd9826878441e', 32212],
    'assets/canna-art/strains/wedding-cake-badge.webp': ['7e2be34dd1d196903c2b26827f608bc17d7ecdb5b87ea2223f81f24b30cee3b8', 6732],
    'assets/canna-art/strains/wedding-cake-card.webp': ['b6f7949fed753f66f3628f25b0090f0af0bc3815d3005f1b34a907ff953faf31', 36746],
    'assets/canna-art/strains/white-truffle-badge.webp': ['512425eb23e9194ad38ff354a4e41f7386f81591a319ecefc4b73d23b3214bae', 7806],
    'assets/canna-art/strains/white-truffle-card.webp': ['08c16a2976fd1823608c49d5a55b881db5e0132eb0f391b12033208e4c53a8c6', 35884],
    'assets/canna-art/strains/white-widow-badge.webp': ['ad9a4f92405ebeb13addae43559a6f1821abbb49f13040f33a4a9850c49879b3', 6492],
    'assets/canna-art/strains/white-widow-card.webp': ['d1c2e7430d5e912bec7e07fb2792c87d85004af585df1ed58f9f5a0c065ddc5c', 35598],
    'assets/canna-art/strains/zkittlez-badge.webp': ['449df7a0c5cd74f005441c203e5e1408095a98a226c51b5200f8465ba7b8abda', 7228],
    'assets/canna-art/strains/zkittlez-card.webp': ['05108fbaf631766fe8e5a2a472294980a9fed60e29f5cf2ab84c6ece2e9d9ae8', 36328],
    'assets/canna-art/ui/rustic-surface-atlas.webp': ['10d5f3ec4601a618871a31a58ea2f24d763eabafb0365d3baf0bf38dc926f490', 168346],
    'assets/fonts/caprasimo.woff2': ['b1969861df075a84958e7085a04de23f57a2fb6872be63d15dfaad0963c181e5', 20888],
    'assets/fonts/figtree.woff2': ['4ba7d3d096695818fe0686be4f1e82c6b05134e18a22260336130335027462dd', 20156],
    'assets/icons/apple-touch-icon.png': ['9c6e3210379d5bb595cd9bf064ae19c4a30864b49b2f6f7930cf1b6be5998b69', 28915],
    'assets/icons/favicon-32.png': ['35d0ba6c4d48781d0e9b38bee4d9d076567ba1a633b550bd81c2662404b8ca09', 2514],
    'assets/icons/icon-192.png': ['f28fc586a984063cc238482cccad75215e41ce5055ca68c1bf91b645f1dab958', 37652],
    'assets/icons/icon-512.png': ['b1d2bb8923ccba40be3b270d8a3bd3a16469eba3a992127515cd640850a18fd2', 146401],
    'assets/icons/icon-maskable-192.png': ['2741c8a1e9844dc8659e5d7291bcf27a55196d100ec4332bb7761b2300c340c9', 27439],
    'assets/icons/icon-maskable-512.png': ['6b8a4601b7789bc38d85dcc3062845b751b22302bd0cdb224badf9dd62f5d609', 103989],
    'assets/lib/p5.min.js': ['bb7f8f14b9ce2e2344ff5cd6c06f2e105eb99541ecbfec77139e2886d9c0b9ba', 977055],
    'assets/lib/p5.sound.min.js': ['f067ef7cf80b3561327e7b14661ec980fbd34b2baf1e0a9d529a120132ba0107', 200064],
    'assets/music/daytime.mp3': ['9cc1221e83e3d943fad0ba26ef60e27d13faa3451b10a98b4ef66f1e52b6fb9e', 4363149],
    'assets/music/frost.mp3': ['f9c03a55b7ae3a5f1cd8dad459d4fe4bc224bad1888ad4bbc8a8c01592b265bf', 3447614],
    'assets/music/in-game-menus.mp3': ['077ca72a0c58012d05a968c38c25ba127e1d737c0a5763f3906e12a60f08b458', 4795230],
    'assets/music/main-menu.mp3': ['5c6b74b6e94ce9156e40348e9e6da7b47a9ede2fae5e59fd9f3eeb0a5ecf9e5f', 2133552],
    'assets/music/rain.mp3': ['2ba396efdd4b84a3bdd79e1d9d6d5303248cd559a3acd10c5db04c40ddecadda', 3229749],
    'assets/music/story/scene-back-at-gate.mp3': ['c89c5726f0dca7dddd276de9da6c830627cc08864b4c042013c457c0263bd865', 1368257],
    'assets/music/story/scene-epilogue.mp3': ['e0cecdd8390e16e4ca92732eb15dc2a792984df093c6a318da7fdadd75c97914', 1579593],
    'assets/music/story/scene-first-shift.mp3': ['bfede8437769f2b96023f1677d145b24f0042f6820449174be20af4165073b8f', 1269385],
    'assets/music/story/scene-gray-dossier.mp3': ['f5f6884ddf9e43979f74c046214ae946a45e4891b5141da63aa8bde84a6fc9bf', 1487147],
    'assets/music/story/scene-half-price.mp3': ['5b89d3d5d9fce254150aba7a845391d85e1e4bc2f7ea7be58cfb1bd8e0c67da7', 1678863],
    'assets/music/story/scene-meteor-night.mp3': ['b1d9794f8fbbbe298d65e601aa22e10c2b4558dd201bdce03ce555dfed7e5afb', 1552121],
    'assets/music/story/scene-nina-fridays.mp3': ['b7054fca1eab67ec9984e41ba07df53ad61a81dbe5246bfd7b9a6910b7cc2614', 1306456],
    'assets/music/story/scene-prologue.mp3': ['8e4b705d1657ac90f80ab1f7455e1c23c7454f705d81e2eb9241eec332205aa2', 1340055],
    'assets/music/story/scene-third-wave.mp3': ['d8c0f601008b42f4f0543eed8c3095691c565816e408cc6218969ef266462c8c', 1475027],
    'assets/music/story/scene-trent-arithmetic.mp3': ['2a4adeb48227729c7d76e1979ed213867c24c198be4b83515ec2203cecc20b8c', 1366397],
    'index.html': ['b3b10b809a637d1cfd2a3838220114b61c6edf13b3a31dd872e6c9362c39d93c', 3969],
    'index.js': ['e90fdcf610bfb2da79959e061e36d359c3d42dab40c47efc38203b98ff5c5fec', 812660],
    'inspiresoftwareintro.mp4': ['8a6ce01dde56350a8e13aa09b194a4205ca13e1e826d34e71381896a20cbcb88', 278774],
    'manifest.webmanifest': ['b6e42b2d95284b3404a1058d2d6203290fb5e62a0cfced6cd716793a490bbd3a', 856],
    'styles.css': ['4696d9edd0aa93ecd5184ca3287460434098d7cf9f16c1232afe0c9360191c8e', 5881]
};
// PACK END

const PREFIX = 'canna-cultivator-pack-'; // Other games share this origin, and its caches
const CACHE = PREFIX + VERSION;
const ROOT = new URL(self.registration.scope);
const urlOf = path => new URL(path, ROOT).href;

self.addEventListener('install', event => event.waitUntil(fillPack()));

self.addEventListener('activate', event => event.waitUntil((async () => {
    await dropOthers();
    await self.clients.claim();
})()));

// Clear away the other packs, unless this one lacks something: it may be mended from them. A still
// newer pack may be downloading, and that one clears up when its own turn comes.
async function dropOthers() {
    if (self.registration.installing || self.registration.waiting || (await missingFrom(CACHE)).length) return;
    for (const name of await caches.keys()) {
        if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    }
}

// The browser may have dropped files since the pack arrived, so look again before taking over
async function takeOver() {
    if ((await missingFrom(CACHE)).length) await fillPack();
    await self.skipWaiting();
}

self.addEventListener('message', event => {
    if (event.data === 'apply') event.waitUntil(takeOver());
    if (event.data === 'status') event.waitUntil(report(event.ports[0]));
});

// --- Downloading ---
const TRIES = 2; // For each file, before leaving the rest for later
const GIVE_UP = 6; // Failures in one go: the connection is gone

const sizeOf = paths => paths.reduce((sum, path) => sum + PACK[path][1], 0);
const everything = Object.keys(PACK);

async function matches(bytes, path) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return Array.from(digest, b => b.toString(16).padStart(2, '0')).join('') === PACK[path][0];
}

async function missingFrom(name) {
    const stored = new Set((await (await caches.open(name)).keys()).map(request => request.url));
    return everything.filter(path => !stored.has(urlOf(path)));
}

const olderPacks = async () => (await caches.keys()).filter(name => name.startsWith(PREFIX) && name !== CACHE);

// Fetch whatever the pack still lacks, small files first, so that long music does not hold up the
// pictures and sounds of the next screen. Throws unless all of it is there at the end; what did
// arrive stays, so the next try carries on from it. Pages are told how far it is, and why it stopped.
async function fillPack() {
    const size = sizeOf(everything);
    try {
        const cache = await caches.open(CACHE);
        const older = await olderPacks();
        const todo = (await missingFrom(CACHE)).sort((a, b) => PACK[a][1] - PACK[b][1]);
        let left = todo.length;
        let bytes = size - sizeOf(todo);
        const progress = () => tellPages({ type: 'progress', version: VERSION, done: everything.length - left, total: everything.length, bytes, size });
        progress();
        await tryRoom(size - bytes);
        const tries = {};
        let failures = 0, trouble = null;
        const work = async () => {
            while (todo.length && !trouble) {
                const path = todo.shift();
                try {
                    await cache.put(urlOf(path), await obtain(path, older));
                    left--;
                    bytes += PACK[path][1];
                    progress();
                } catch (error) {
                    tries[path] = (tries[path] || 0) + 1;
                    if (error.name === 'QuotaExceededError' || tries[path] >= TRIES || ++failures >= GIVE_UP) trouble = trouble || error;
                    else todo.push(path); // Once more, after the others
                }
            }
        };
        await Promise.all([work(), work(), work(), work()]);
        if (trouble) throw trouble;
        if ((await missingFrom(CACHE)).length) throw new Error('The pack is incomplete');
    } catch (error) {
        const left = sizeOf(await missingFrom(CACHE).catch(() => everything));
        error.reason = error.name === 'QuotaExceededError' ? 'space' : 'connection';
        error.left = left;
        await tellPages({ type: 'failed', version: VERSION, reason: error.reason, left, bytes: size - left, size });
        throw error;
    }
}

// Find out that there is no room before using any of the player's data. Browsers do not say how much
// they really allow, so write that many blank bytes, and clear them away again.
async function tryRoom(needed) {
    const name = `${PREFIX}room`;
    const block = new Uint8Array(1 << 20);
    const blank = new Blob(Array(Math.ceil(needed / block.length)).fill(block));
    try {
        await (await caches.open(name)).put(urlOf('room'), new Response(blank));
    } catch (error) {
        if (error.name === 'QuotaExceededError') throw error;
    } finally {
        await caches.delete(name);
    }
}

// One file of the pack, from the cheapest place that has the right bytes: an older pack, the
// browser's own cache, or the server. Just after a release the server may still send an old file.
async function obtain(path, older) {
    const sources = [
        ...older.map(name => async () => (await caches.open(name)).match(urlOf(path))),
        () => fetch(urlOf(path)),
        () => fetch(`${urlOf(path)}?v=${VERSION}`, { cache: 'reload' })
    ];
    for (const source of sources) {
        const response = await source();
        if (!response || response.status !== 200) continue;
        const bytes = await response.arrayBuffer();
        if (!await matches(bytes, path)) continue;
        return new Response(bytes, { headers: {
            'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
            'Content-Length': String(bytes.byteLength),
            'Accept-Ranges': 'bytes'
        } });
    }
    throw new Error(`${path} is not the file this release needs`);
}

// Tell a page whether all of the pack is here. If the browser has dropped some, fetch it again.
async function report(port) {
    const answer = missing => ({ version: VERSION, total: everything.length, missing });
    const missing = (await missingFrom(CACHE)).length;
    port.postMessage(answer(missing));
    if (!missing) return;
    try {
        await fillPack();
        port.postMessage(answer(0));
        await dropOthers();
    } catch (error) {
        port.postMessage({ ...answer((await missingFrom(CACHE)).length), failed: true, reason: error.reason, left: error.left });
    }
}

async function tellPages(message) {
    for (const page of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) page.postMessage(message);
}

// --- Answering ---
self.addEventListener('fetch', event => {
    const { request } = event;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;
    const path = url.pathname.slice(ROOT.pathname.length) || 'index.html';
    if (Object.hasOwn(PACK, path)) event.respondWith(fromPack(path, request));
    // Any other address in the project: the real page, or the game when there is no connection
    else if (request.mode === 'navigate') event.respondWith(fetch(request).catch(() => Response.redirect(ROOT.href)));
});

async function fromPack(path, request) {
    let response = null;
    try {
        response = await (await caches.open(CACHE)).match(urlOf(path)) || await mend(path);
    } catch (e) { /* Neither here nor to be had: whatever the server says */ }
    if (!response) return fetch(request);
    const range = request.headers.get('Range');
    return range ? partOf(response, range) : response;
}

// A file the browser has dropped is put back as it is asked for, and only if it belongs to this release
const mending = new Map(); // path -> the one download that all who ask for it share
async function mend(path) {
    if (!mending.has(path)) {
        mending.set(path, (async () => {
            const response = await obtain(path, await olderPacks());
            await (await caches.open(CACHE)).put(urlOf(path), response.clone()).catch(() => {}); // No room: it still plays now
            return response;
        })().finally(() => mending.delete(path)));
    }
    return (await mending.get(path)).clone();
}

// Media elements ask for parts of a file, and Safari will not play without a 206 answer. Caches
// hold only whole files, so cut the part out here.
async function partOf(response, range) {
    const blob = await response.blob();
    const size = blob.size;
    const asked = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    const backwards = asked && asked[1] && asked[2] && Number(asked[2]) < Number(asked[1]);
    if (!asked || backwards || (!asked[1] && !asked[2])) return new Response(blob, { headers: response.headers }); // Not a form we cut: all of it
    const start = asked[1] ? Number(asked[1]) : Math.max(0, size - Number(asked[2]));
    const end = asked[1] && asked[2] ? Math.min(size - 1, Number(asked[2])) : size - 1;
    if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    return new Response(blob.slice(start, end + 1), { status: 206, headers: {
        'Content-Type': response.headers.get('Content-Type'),
        'Content-Length': String(end - start + 1),
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Accept-Ranges': 'bytes'
    } });
}
