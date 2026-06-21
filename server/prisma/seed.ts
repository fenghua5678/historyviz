import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const wuDiText = `黄帝者，少典之子，姓公孙，名曰轩辕。生而神灵，弱而能言，幼而徇齐，长而敦敏，成而聪明。

轩辕之时，神农氏世衰。诸侯相侵伐，暴虐百姓，而神农氏弗能征。于是轩辕乃习用干戈，以征不享，诸侯咸来宾从。而蚩尤最为暴，莫能伐。炎帝欲侵陵诸侯，诸侯咸归轩辕。轩辕乃修德振兵，治五气，蓺五种，抚万民，度四方，教熊罴貔貅貙虎，以与炎帝战于阪泉之野。三战，然后得其志。蚩尤作乱，不用帝命。于是黄帝乃征师诸侯，与蚩尤战于涿鹿之野，遂禽杀蚩尤。而诸侯咸尊轩辕为天子，代神农氏，是为黄帝。天下有不顺者，黄帝从而征之，平者去之，披山通道，未尝宁居。

东至于海，登丸山，及岱宗。西至于空桐，登鸡头。南至于江，登熊湘。北逐荤粥，合符釜山，而邑于涿鹿之阿。迁徙往来无常处，以师兵为营卫。官名皆以云命，为云师。置左右大监，监于万国。万国和，而鬼神、山川、封禅与为多焉。获宝鼎，迎日推策。举风后、力牧、常先、大鸿以治民。顺天地之纪，幽明之占，死生之说，存亡之难。时播百谷草木，淳化鸟兽虫蛾，旁罗日月星辰，水波土石金玉，劳勤心力耳目，节用水火材物。有土德之瑞，故号黄帝。

黄帝二十五子，其得姓者十四人。

黄帝居轩辕之丘，而娶于西陵之女，是为嫘祖。嫘祖为黄帝正妃，生二子，其后皆有天下：其一曰玄嚣，是为青阳，青阳降居江水；其二曰昌意，降居若水。昌意娶蜀山氏女，曰昌仆，生高阳，高阳有圣德焉。黄帝崩，葬桥山。其孙昌意之子高阳立，是为帝颛顼也。

帝颛顼高阳者，黄帝之孙而昌意之子也。静渊以有谋，疏通而知事；养材以任地，载时以象天，依鬼神以制义，治气以教化，絜诚以祭祀。北至于幽陵，南至于交趾，西至于流沙，东至于蟠木。动静之物，大小之神，日月所照，莫不砥属。

帝颛顼生子曰穷蝉。颛顼崩，而玄嚣之孙高辛立，是为帝喾。

帝喾高辛者，黄帝之曾孙也。高辛父曰蟜极，蟜极父曰玄嚣，玄嚣父曰黄帝。自玄嚣与蟜极皆不得在位，至高辛即帝位。高辛于颛顼为族子。

高辛生而神灵，自言其名。普施利物，不于其身。聪以知远，明以察微。顺天之义，知民之急。仁而威，惠而信，修身而天下服。取地之财而节用之，抚教万民而利诲之，历日月而迎送之，明鬼神而敬事之。其色郁郁，其德嶷嶷。其动也时，其服也士。帝喾溉执中而遍天下，日月所照，风雨所至，莫不从服。

帝喾娶陈锋氏女，生放勋。娶娵訾氏女，生挚。帝喾崩，而挚代立。帝挚立，不善，而弟放勋立，是为帝尧。

帝尧者，放勋。其仁如天，其知如神。就之如日，望之如云。富而不骄，贵而不舒。黄收纯衣，彤车乘白马。能明驯德，以亲九族。九族既睦，平章百姓。百姓昭明，合和万国。

乃命羲、和，敬顺昊天，数法日月星辰，敬授民时。分命羲仲，居郁夷，曰旸谷。敬道日出，便程东作。日中，星鸟，以殷中春。其民析，鸟兽字微。申命羲叔，居南交。便程南讹，敬致。日永，星火，以正中夏。其民因，鸟兽希革。申命和仲，居西土，曰昧谷。敬道日入，便程西成。夜中，星虚，以正中秋。其民夷易，鸟兽毛毨。申命和叔；居北方，曰幽都。便在伏物。日短，星昴，以正中冬。其民燠，鸟兽氄毛。岁三百六十六日，以闰月正四时。信饬百官，众功皆兴。

尧曰："谁可顺此事？"放齐曰："嗣子丹朱开明。"尧曰："吁！顽凶，不用。"尧又曰："谁可者？"驩兜曰："共工旁聚布功，可用。"尧曰："共工善言，其用僻，似恭漫天，不可。"尧又曰："嗟，四岳，汤汤洪水滔天，浩浩怀山襄陵，下民其忧，有能使治者？"皆曰鲧可。尧曰："鲧负命毁族，不可。"岳曰："异哉，试不可用而已。"尧于是听岳用鲧。九岁，功用不成。

尧曰："嗟！四岳：朕在位七十载，汝能庸命，践朕位？"岳应曰："鄙德忝帝位。"尧曰："悉举贵戚及疏远隐匿者。"众皆言于尧曰："有矜在民间，曰虞舜。"尧曰："然，朕闻之。其何如？"岳曰："盲者子。父顽，母嚚，弟傲，能和以孝，烝烝治，不至奸。"尧曰："吾其试哉。"于是尧妻之二女，观其德于二女。舜饬下二女于妫汭，如妇礼。尧善之，乃使舜慎和五典，五典能从。乃遍入百官，百官时序。宾于四门，四门穆穆，诸侯远方宾客皆敬。尧使舜入山林川泽，暴风雷雨，舜行不迷。尧以为圣，召舜曰："女谋事至而言可绩，三年矣。女登帝位。"舜让于德不怿。正月上日，舜受终于文祖。文祖者，尧大祖也。

于是帝尧老，命舜摄行天子之政，以观天命。舜乃在璿玑玉衡，以齐七政。遂类于上帝，禋于六宗，望于山川，辩于群神。揖五瑞，择吉月日，见四岳诸牧，班瑞。岁二月，东巡狩，至于岱宗，祡，望秩于山川。遂见东方君长，合时月正日，同律度量衡，修五礼五玉三帛二生一死为挚，如五器，卒乃复。五月，南巡狩；八月，西巡狩；十一月，北巡狩：皆如初。归，至于祖祢庙，用特牛礼。五岁一巡狩，群后四朝。遍告以言，明试以功，车服以庸。肇十有二州，决川。象以典刑，流宥五刑，鞭作官刑，扑作教刑，金作赎刑。眚灾过，赦；怙终贼，刑。钦哉，钦哉，惟刑之静哉！

驩兜进言共工，尧曰不可而试之工师，共工果淫辟。四岳举鲧治鸿水，尧以为不可，岳彊请试之，试之而无功，故百姓不便。三苗在江淮、荆州数为乱。于是舜归而言于帝，请流共工于幽陵，以变北狄；放驩兜于崇山，以变南蛮；迁三苗于三危，以变西戎；殛鲧于羽山，以变东夷：四罪而天下咸服。

尧立七十年得舜，二十年而老，令舜摄行天子之政，荐之于天。尧辟位凡二十八年而崩。百姓悲哀，如丧父母。三年，四方莫举乐，以思尧。尧知子丹朱之不肖，不足授天下，于是乃权授舜。授舜，则天下得其利而丹朱病；授丹朱，则天下病而丹朱得其利。尧曰"终不以天下之病而利一人"，而卒授舜以天下。尧崩，三年之丧毕，舜让辟丹朱于南河之南。诸侯朝觐者不之丹朱而之舜，狱讼者不之丹朱而之舜，讴歌者不讴歌丹朱而讴歌舜。舜曰"天也"，夫而后之中国践天子位焉，是为帝舜。

虞舜者，名曰重华。重华父曰瞽叟，瞽叟父曰桥牛，桥牛父曰句望，句望父曰敬康，敬康父曰穷蝉，穷蝉父曰帝颛顼，颛顼父曰昌意：以至舜七世矣。自从穷蝉以至帝舜，皆微为庶人。

舜父瞽叟盲，而舜母死，瞽叟更娶妻而生象，象傲。瞽叟爱后妻子，常欲杀舜，舜避逃；及有小过，则受罪。舜事父及后母与弟，日以笃谨，匪有解。

舜，冀州之人也。舜耕历山，渔雷泽，陶河滨，作什器于寿丘，就时于负夏。舜父瞽叟顽，母嚚，弟象傲，皆欲杀舜。舜顺适不失子道，兄弟孝慈。欲杀，不可得；即求，尝在侧。

舜年二十以孝闻。三十而帝尧问可用者，四岳咸荐虞舜，曰可。于是尧乃以二女妻舜以观其内，使九男与处以观其外。舜居妫汭，内行弥谨。尧二女不敢以贵骄事舜亲戚，甚有妇道。尧九男皆益笃。舜耕历山，历山之人皆让畔；渔雷泽，雷泽上人皆让居；陶河滨，河滨器皆不苦窳。一年而所居成聚，二年成邑，三年成都。尧乃赐舜絺衣，与琴，为筑仓廪，予牛羊。瞽叟尚复欲杀之，使舜上涂廪，瞽叟从下纵火焚廪。舜乃以两笠自扞而下，去，得不死。后瞽叟又使舜穿井，舜穿井为匿空旁出。舜既入深，瞽叟与象共下土实井，舜从匿空出，去。瞽叟、象喜，以舜为已死。象曰"本谋者象。"象与其父母分，于是曰："舜妻尧二女，与琴，象取之。牛羊仓廪予父母。"象乃止舜宫居，鼓其琴。舜往见之。象鄂不怿，曰："我思舜正郁陶！"舜曰："然，尔其庶矣！"舜复事瞽叟爱弟弥谨。于是尧乃试舜五典百官，皆治。

昔高阳氏有才子八人，世得其利，谓之"八恺"。高辛氏有才子八人，世谓之"八元"。此十六族者，世济其美，不陨其名。至于尧，尧未能举。舜举八恺，使主后土，以揆百事，莫不时序。举八元，使布五教于四方，父义，母慈，兄友，弟恭，子孝，内平外成。

昔帝鸿氏有不才子，掩义隐贼，好行凶慝，天下谓之浑沌。少暤氏有不才子，毁信恶忠，崇饰恶言，天下谓之穷奇。颛顼氏有不才子，不可教训，不知话言，天下谓之檮杌。此三族世忧之。至于尧，尧未能去。缙云氏有不才子，贪于饮食，冒于货贿，天下谓之饕餮。天下恶之，比之三凶。舜宾于四门，乃流四凶族，迁于四裔，以御螭魅，于是四门辟，言毋凶人也。

舜入于大麓，烈风雷雨不迷，尧乃知舜之足授天下。尧老，使舜摄行天子政，巡狩。舜得举用事二十年，而尧使摄政。摄政八年而尧崩。三年丧毕，让丹朱，天下归舜。而禹、皋陶、契、后稷、伯夷、夔、龙、倕、益、彭祖自尧时而皆举用，未有分职。于是舜乃至于文祖，谋于四岳，辟四门，明通四方耳目，命十二牧论帝德，行厚德，远佞人，则蛮夷率服。

舜谓四岳曰："有能奋庸美尧之事者，使居官相事？"皆曰："伯禹为司空，可美帝功。"舜曰："嗟，然！禹，汝平水土，维是勉哉。"禹拜稽首，让于稷、契与皋陶。舜曰："然，往矣。"舜曰："弃，黎民始饥，汝后稷播时百谷。"舜曰："契，百姓不亲，五品不驯，汝为司徒，而敬敷五教，在宽。"舜曰："皋陶，蛮夷猾夏，寇贼奸轨，汝作士，五刑有服，五服三就；五流有度，五度三居：维明能信。"舜曰："谁能驯予工？"皆曰垂可。于是以垂为共工。舜曰："谁能驯予上下草木鸟兽？"皆曰益可。于是以益为朕虞。益拜稽首，让于诸臣朱虎、熊罴。舜曰："往矣，汝谐。"遂以朱虎、熊罴为佐。舜曰："嗟！四岳，有能典朕三礼？"皆曰伯夷可。舜曰："嗟，伯夷，以汝为秩宗，夙夜维敬，直哉维静絜。"伯夷让夔、龙。舜曰："然。以夔为典乐，教稺子，直而温，宽而栗，刚而毋虐，简而毋傲；诗言意，歌长言，声依永，律和声，八音能谐，毋相夺伦，神人以和。"夔曰："于！予击石拊石，百兽率舞。"舜曰："龙，朕畏忌谗说殄伪，振惊朕众，命汝为纳言，夙夜出入朕命，惟信。"舜曰："嗟，女二十有二人，敬哉，惟时相天事。"三岁一考功，三考绌陟，远近众功咸兴。分北三苗。

此二十二人咸成厥功：皋陶为大理，平，民各伏得其实；伯夷主礼，上下咸让；垂主工师，百工致功；益主虞，山泽辟；弃主稷，百谷时茂；契主司徒，百姓亲和；龙主宾客，远人至；十二牧行而九州莫敢辟违；唯禹之功为大，披九山，通九泽，决九河，定九州，各以其职来贡，不失厥宜。方五千里，至于荒服。南抚交趾、北发，西戎、析枝、渠廋、氐、羌，北山戎、发、息慎，东长、鸟夷，四海之内咸戴帝舜之功。于是禹乃兴九招之乐，致异物，凤皇来翔。天下明德皆自虞帝始。

舜年二十以孝闻，年三十尧举之，年五十摄行天子事，年五十八尧崩，年六十一代尧践帝位。践帝位三十九年，南巡狩，崩于苍梧之野。葬于江南九疑，是为零陵。舜之践帝位，载天子旗，往朝父瞽叟，夔夔唯谨，如子道。封弟象为诸侯。舜子商均亦不肖，舜乃豫荐禹于天。十七年而崩。三年丧毕，禹亦乃让舜子，如舜让尧子。诸侯归之，然后禹践天子位。尧子丹朱，舜子商均，皆有疆土，以奉先祀。服其服，礼乐如之。以客见天子，天子弗臣，示不敢专也。

自黄帝至舜、禹，皆同姓而异其国号，以章明德。故黄帝为有熊，帝颛顼为高阳，帝喾为高辛，帝尧为陶唐，帝舜为有虞。帝禹为夏后而别氏，姓姒氏。契为商，姓子氏。弃为周，姓姬氏。

太史公曰：学者多称五帝，尚矣。然尚书独载尧以来；而百家言黄帝，其文不雅驯，荐绅先生难言之。孔子所传宰予问五帝德及帝系姓，儒者或不传。余尝西至空桐，北过涿鹿，东渐于海，南浮江淮矣，至长老皆各往往称黄帝、尧、舜之处，风教固殊焉，总之不离古文者近是。予观春秋、国语，其发明五帝德、帝系姓章矣，顾弟弗深考，其所表见皆不虚。书缺有间矣，其轶乃时时见于他说。非好学深思，心知其意，固难为浅见寡闻道也。余并论次，择其言尤雅者，故著为本纪书首。`;

const people = [
  { id: 'huangdi', name: '黄帝', fullName: '轩辕', title: '黄帝', group: 'emperor', description: '少典之子，代神农氏为天子', dynasty: '上古', birthYear: null, deathYear: null, office: '天子', location: '涿鹿', origin: '有熊' },
  { id: 'shennong', name: '神农氏', group: 'emperor', description: '世衰，被黄帝所取代', dynasty: '上古', birthYear: null, deathYear: null, office: '天子', location: null, origin: null },
  { id: 'yandi', name: '炎帝', group: 'enemy', description: '欲侵陵诸侯，与黄帝战于阪泉', dynasty: '上古', birthYear: null, deathYear: null, office: null, location: '阪泉', origin: null },
  { id: 'chiyou', name: '蚩尤', group: 'enemy', description: '最为暴，与黄帝战于涿鹿之野', dynasty: '上古', birthYear: null, deathYear: null, office: null, location: '涿鹿', origin: null },
  { id: 'leizu', name: '嫘祖', group: 'royal', description: '西陵之女，黄帝正妃', dynasty: '上古', birthYear: null, deathYear: null, office: null, location: null, origin: '西陵' },
  { id: 'xuanxiao', name: '玄嚣', fullName: '青阳', group: 'royal', description: '黄帝长子，降居江水', dynasty: '上古', birthYear: null, deathYear: null, office: null, location: '江水', origin: null },
  { id: 'changyi', name: '昌意', group: 'royal', description: '黄帝次子，降居若水', dynasty: '上古', birthYear: null, deathYear: null, office: null, location: '若水', origin: null },
  { id: 'changpu', name: '昌仆', group: 'royal', description: '蜀山氏女，昌意之妻', dynasty: '上古', birthYear: null, deathYear: null, office: null, location: null, origin: '蜀山' },
  { id: 'zhuanxu', name: '帝颛顼', fullName: '高阳', title: '帝颛顼', group: 'emperor', description: '黄帝之孙，昌意之子', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '天子', location: null, origin: null },
  { id: 'qiongchan', name: '穷蝉', group: 'royal', description: '颛顼之子，舜之先祖', dynasty: '五帝时期', birthYear: null, deathYear: null, office: null, location: null, origin: null },
  { id: 'ku', name: '帝喾', fullName: '高辛', title: '帝喾', group: 'emperor', description: '黄帝之曾孙，玄嚣之孙', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '天子', location: '亳', origin: null },
  { id: 'jiaoji', name: '蟜极', group: 'royal', description: '玄嚣之子，帝喾之父', dynasty: '五帝时期', birthYear: null, deathYear: null, office: null, location: null, origin: null },
  { id: 'fangxun', name: '放勋', fullName: '帝尧', title: '帝尧', group: 'emperor', description: '帝喾之子，陶唐氏', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '天子', location: '平阳', origin: '陶唐' },
  { id: 'zhi', name: '挚', group: 'royal', description: '帝喾之子，代立而不善', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '天子', location: null, origin: null },
  { id: 'danzhu', name: '丹朱', group: 'royal', description: '尧之子，不肖', dynasty: '五帝时期', birthYear: null, deathYear: null, office: null, location: '丹渊', origin: null },
  { id: 'shun', name: '帝舜', fullName: '重华', title: '帝舜', group: 'emperor', description: '有虞氏，受尧禅让', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '天子', location: '蒲坂', origin: '冀州' },
  { id: 'gusou', name: '瞽叟', group: 'other', description: '舜父，盲者', dynasty: '五帝时期', birthYear: null, deathYear: null, office: null, location: '历山', origin: '冀州' },
  { id: 'xiang', name: '象', group: 'other', description: '舜弟，傲而欲杀舜', dynasty: '五帝时期', birthYear: null, deathYear: null, office: null, location: null, origin: '冀州' },
  { id: 'gun', name: '鲧', group: 'official', description: '治水九年，功用不成', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '崇伯', location: '羽山', origin: '崇' },
  { id: 'gonggong', name: '共工', group: 'enemy', description: '善言而淫辟，被流放', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '工师', location: '幽陵', origin: null },
  { id: 'huandou', name: '驩兜', group: 'official', description: '荐共工，后被流放', dynasty: '五帝时期', birthYear: null, deathYear: null, office: null, location: '崇山', origin: null },
  { id: 'yu', name: '禹', group: 'official', description: '伯禹，平水土，功最大', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '司空', location: null, origin: '崇' },
  { id: 'gaoyao', name: '皋陶', group: 'official', description: '作士，主刑狱', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '士', location: null, origin: null },
  { id: 'qi', name: '契', group: 'official', description: '司徒，敬敷五教', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '司徒', location: null, origin: '商' },
  { id: 'houji', name: '后稷', fullName: '弃', group: 'official', description: '播时百谷', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '后稷', location: null, origin: '邰' },
  { id: 'boyi', name: '伯夷', group: 'official', description: '秩宗，主三礼', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '秩宗', location: null, origin: null },
  { id: 'kui', name: '夔', group: 'official', description: '典乐', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '典乐', location: null, origin: null },
  { id: 'long', name: '龙', group: 'official', description: '纳言', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '纳言', location: null, origin: null },
  { id: 'chui', name: '垂', group: 'official', description: '共工，主百工', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '共工', location: null, origin: null },
  { id: 'yi', name: '益', group: 'official', description: '朕虞，主草木鸟兽', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '朕虞', location: null, origin: null },
  { id: 'siyue', name: '四岳', group: 'official', description: '四方诸侯之长', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '诸侯之长', location: null, origin: null },
  { id: 'fangqi', name: '放齐', group: 'official', description: '荐丹朱于尧', dynasty: '五帝时期', birthYear: null, deathYear: null, office: null, location: null, origin: null },
  { id: 'sanmiao', name: '三苗', group: 'enemy', description: '在江淮荆州数为乱', dynasty: '五帝时期', birthYear: null, deathYear: null, office: null, location: '三危', origin: '江淮荆州' },
  { id: 'xiehe', name: '羲和', group: 'official', description: '掌天文历法', dynasty: '五帝时期', birthYear: null, deathYear: null, office: '天文官', location: null, origin: null },
  { id: 'shangjun', name: '商均', group: 'royal', description: '舜子，不肖', dynasty: '五帝时期', birthYear: null, deathYear: null, office: null, location: null, origin: null },
];

const relations = [
  { id: 'r1', fromId: 'huangdi', toId: 'leizu', type: 'husband', typeLabel: '夫妻' },
  { id: 'r2', fromId: 'huangdi', toId: 'xuanxiao', type: 'father', typeLabel: '父子' },
  { id: 'r3', fromId: 'huangdi', toId: 'changyi', type: 'father', typeLabel: '父子' },
  { id: 'r4', fromId: 'changyi', toId: 'changpu', type: 'husband', typeLabel: '夫妻' },
  { id: 'r5', fromId: 'changyi', toId: 'zhuanxu', type: 'father', typeLabel: '父子' },
  { id: 'r6', fromId: 'zhuanxu', toId: 'qiongchan', type: 'father', typeLabel: '父子' },
  { id: 'r7', fromId: 'xuanxiao', toId: 'jiaoji', type: 'father', typeLabel: '父子' },
  { id: 'r8', fromId: 'jiaoji', toId: 'ku', type: 'father', typeLabel: '父子' },
  { id: 'r9', fromId: 'ku', toId: 'fangxun', type: 'father', typeLabel: '父子' },
  { id: 'r10', fromId: 'ku', toId: 'zhi', type: 'father', typeLabel: '父子' },
  { id: 'r11', fromId: 'fangxun', toId: 'danzhu', type: 'father', typeLabel: '父子' },
  { id: 'r12', fromId: 'gusou', toId: 'shun', type: 'father', typeLabel: '父子' },
  { id: 'r13', fromId: 'gusou', toId: 'xiang', type: 'father', typeLabel: '父子' },
  { id: 'r14', fromId: 'qiongchan', toId: 'gusou', type: 'other', typeLabel: '先祖', description: '自穷蝉至舜七世' },
  { id: 'r15', fromId: 'fangxun', toId: 'shun', type: 'abdicate', typeLabel: '禅让', description: '尧授舜以天下' },
  { id: 'r16', fromId: 'shun', toId: 'yu', type: 'abdicate', typeLabel: '禅让', description: '舜荐禹于天' },
  { id: 'r17', fromId: 'huangdi', toId: 'yandi', type: 'enemy', typeLabel: '敌对→臣服', description: '战于阪泉之野' },
  { id: 'r18', fromId: 'huangdi', toId: 'chiyou', type: 'enemy', typeLabel: '敌对', description: '战于涿鹿之野' },
  { id: 'r19', fromId: 'fangxun', toId: 'gonggong', type: 'monarch', typeLabel: '君臣', description: '试之工师，果淫辟' },
  { id: 'r20', fromId: 'fangxun', toId: 'gun', type: 'monarch', typeLabel: '君臣', description: '听岳用鲧治水' },
  { id: 'r21', fromId: 'huandou', toId: 'gonggong', type: 'other', typeLabel: '举荐', description: '驩兜进言共工可用' },
  { id: 'r22', fromId: 'siyue', toId: 'fangxun', type: 'monarch', typeLabel: '君臣', description: '四岳议政' },
  { id: 'r23', fromId: 'siyue', toId: 'shun', type: 'other', typeLabel: '举荐', description: '四岳咸荐虞舜' },
  { id: 'r24', fromId: 'fangqi', toId: 'fangxun', type: 'monarch', typeLabel: '君臣', description: '放齐荐丹朱' },
  { id: 'r25', fromId: 'shun', toId: 'gonggong', type: 'other', typeLabel: '流放', description: '流共工于幽陵' },
  { id: 'r26', fromId: 'shun', toId: 'huandou', type: 'other', typeLabel: '流放', description: '放驩兜于崇山' },
  { id: 'r27', fromId: 'shun', toId: 'gun', type: 'other', typeLabel: '诛殛', description: '殛鲧于羽山' },
  { id: 'r28', fromId: 'shun', toId: 'sanmiao', type: 'other', typeLabel: '征迁', description: '迁三苗于三危' },
  { id: 'r29', fromId: 'shun', toId: 'yu', type: 'monarch', typeLabel: '君臣', description: '命禹为司空，平水土' },
  { id: 'r30', fromId: 'shun', toId: 'houji', type: 'monarch', typeLabel: '君臣', description: '命弃为后稷' },
  { id: 'r31', fromId: 'shun', toId: 'qi', type: 'monarch', typeLabel: '君臣', description: '命契为司徒' },
  { id: 'r32', fromId: 'shun', toId: 'gaoyao', type: 'monarch', typeLabel: '君臣', description: '命皋陶作士' },
  { id: 'r33', fromId: 'shun', toId: 'boyi', type: 'monarch', typeLabel: '君臣', description: '命伯夷为秩宗' },
  { id: 'r34', fromId: 'shun', toId: 'kui', type: 'monarch', typeLabel: '君臣', description: '命夔典乐' },
  { id: 'r35', fromId: 'shun', toId: 'long', type: 'monarch', typeLabel: '君臣', description: '命龙为纳言' },
  { id: 'r36', fromId: 'shun', toId: 'chui', type: 'monarch', typeLabel: '君臣', description: '命垂为共工' },
  { id: 'r37', fromId: 'shun', toId: 'yi', type: 'monarch', typeLabel: '君臣', description: '命益为朕虞' },
  { id: 'r38', fromId: 'shun', toId: 'siyue', type: 'monarch', typeLabel: '君臣', description: '谋于四岳' },
];

const events = [
  { id: 'e1', title: '神农氏世衰，诸侯相侵伐', timeNote: '黄帝时期', order: 1, description: '神农氏弗能征，轩辕习用干戈，诸侯咸来宾从。', category: 'politics', location: null, significance: '为黄帝崛起创造条件', relatedPeople: ['huangdi', 'shennong'] },
  { id: 'e2', title: '阪泉之战', timeNote: '黄帝时期', order: 2, description: '轩辕与炎帝战于阪泉之野，三战然后得其志。', category: 'war', location: '阪泉之野', significance: '黄帝击败炎帝，奠定霸主地位', relatedPeople: ['huangdi', 'yandi'] },
  { id: 'e3', title: '涿鹿之战', timeNote: '黄帝时期', order: 3, description: '黄帝征师诸侯，与蚩尤战于涿鹿之野，遂禽杀蚩尤。', category: 'war', location: '涿鹿之野', significance: '擒杀蚩尤，诸侯尊轩辕为天子', relatedPeople: ['huangdi', 'chiyou'] },
  { id: 'e4', title: '黄帝即位', timeNote: '黄帝时期', order: 4, description: '诸侯咸尊轩辕为天子，代神农氏，是为黄帝。', category: 'politics', location: '涿鹿', significance: '建立黄帝政权，开启华夏文明', relatedPeople: ['huangdi'] },
  { id: 'e5', title: '黄帝娶嫘祖，生子二', timeNote: '黄帝时期', order: 5, description: '黄帝居轩辕之丘，娶于西陵之女嫘祖，生玄嚣、昌意。', category: 'other', location: '轩辕之丘', significance: '嫘祖为黄帝正妃，后裔皆有天下', relatedPeople: ['huangdi', 'leizu', 'xuanxiao', 'changyi'] },
  { id: 'e6', title: '帝颛顼立', timeNote: '黄帝崩后', order: 6, description: '黄帝崩，葬桥山。昌意之子高阳立，是为帝颛顼。', category: 'politics', location: null, significance: '黄帝之孙继位，延续帝统', relatedPeople: ['huangdi', 'zhuanxu', 'changyi'] },
  { id: 'e7', title: '帝喾立', timeNote: '颛顼崩后', order: 7, description: '玄嚣之孙高辛立，是为帝喾。', category: 'politics', location: '亳', significance: '帝位转入玄嚣一系', relatedPeople: ['ku', 'zhuanxu', 'xuanxiao'] },
  { id: 'e8', title: '帝挚立，不善，放勋立为帝尧', timeNote: '帝喾崩后', order: 8, description: '帝喾崩，挚代立，不善，弟放勋立，是为帝尧。', category: 'politics', location: null, significance: '帝尧开启盛世', relatedPeople: ['ku', 'zhi', 'fangxun'] },
  { id: 'e9', title: '尧命羲和，敬授民时', timeNote: '帝尧时期', order: 9, description: '乃命羲和，数法日月星辰，分命四方，以闰月正四时。', category: 'ritual', location: null, significance: '建立历法制度，指导农业生产', relatedPeople: ['fangxun', 'xiehe'] },
  { id: 'e10', title: '四岳荐舜，尧妻以二女', timeNote: '尧在位七十年', order: 10, description: '尧闻舜孝，妻之二女，试以五典百官。', category: 'politics', location: null, significance: '舜开始进入权力中心', relatedPeople: ['fangxun', 'shun', 'siyue'] },
  { id: 'e11', title: '舜摄行天子政', timeNote: '尧老', order: 11, description: '尧老，命舜摄行天子政，类于上帝，禋于六宗，巡狩四方。', category: 'politics', location: null, significance: '舜实际掌权，巡狩天下', relatedPeople: ['fangxun', 'shun'] },
  { id: 'e12', title: '流四凶', timeNote: '舜摄政时', order: 12, description: '流共工于幽陵，放驩兜于崇山，迁三苗于三危，殛鲧于羽山。', category: 'punishment', location: null, significance: '四罪而天下咸服', relatedPeople: ['shun', 'gonggong', 'huandou', 'sanmiao', 'gun'] },
  { id: 'e13', title: '尧崩，舜让丹朱', timeNote: '尧崩后', order: 13, description: '尧崩，舜让辟丹朱，诸侯归舜，舜践帝位。', category: 'politics', location: null, significance: '完成禅让，舜正式即位', relatedPeople: ['fangxun', 'shun', 'danzhu'] },
  { id: 'e14', title: '舜举八恺八元、流四凶族', timeNote: '帝舜初期', order: 14, description: '举十六族，布五教于四方；流四凶族于四裔。', category: 'appointment', location: null, significance: '选拔人才，清除恶势力', relatedPeople: ['shun'] },
  { id: 'e15', title: '舜命二十二官职', timeNote: '帝舜时期', order: 15, description: '命禹平水土，弃播百谷，契敷五教，皋陶作士，垂主工，益主虞，伯夷秩宗，夔典乐，龙纳言。', category: 'appointment', location: null, significance: '建立完整的官职体系', relatedPeople: ['shun', 'yu', 'houji', 'qi', 'gaoyao', 'chui', 'yi', 'boyi', 'kui', 'long'] },
  { id: 'e16', title: '禹治水功成，兴九招之乐', timeNote: '帝舜时期', order: 16, description: '披九山，通九泽，决九河，定九州。凤凰来翔。', category: 'politics', location: null, significance: '治水成功，划定九州，天下太平', relatedPeople: ['yu', 'shun'] },
  { id: 'e17', title: '舜崩，禹践天子位', timeNote: '舜崩后', order: 17, description: '舜南巡狩，崩于苍梧。三年丧毕，禹践天子位。', category: 'politics', location: '苍梧', significance: '禅让制度再次完成，禹建立夏朝基础', relatedPeople: ['shun', 'yu'] },
];

async function main() {
  // Create text
  const text = await prisma.text.create({
    data: {
      title: '五帝本纪',
      source: '史记',
      content: wuDiText,
    },
  });

  // Create persons
  for (const p of people) {
    await prisma.person.create({ data: p });
  }

  // Link persons to text
  for (const p of people) {
    await prisma.personOnText.create({
      data: { personId: p.id, textId: text.id },
    });
  }

  // Create relations with textId
  for (const r of relations) {
    await prisma.relation.create({
      data: { ...r, textId: text.id },
    });
  }

  // Create events with textId
  for (const e of events) {
    await prisma.event.create({
      data: { ...e, textId: text.id },
    });
  }

  console.log(`Seeded text ${text.id}: ${text.title}`);
  console.log(`Seeded ${people.length} people, ${relations.length} relations, ${events.length} events`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
