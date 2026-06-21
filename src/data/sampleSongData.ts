import type { AnalysisResult } from '@/types';

export const songData: AnalysisResult = {
  people: [
    { id: 'sushi', name: '苏轼', fullName: '苏东坡', title: '苏轼', group: 'emperor', description: '北宋文宗，词开豪放一派' },
    { id: 'huangtingjian', name: '黄庭坚', fullName: '山谷道人', title: '黄庭坚', group: 'royal', description: '苏门四学士之首，江西诗派' },
    { id: 'qin', name: '秦观', fullName: '淮海居士', title: '秦观', group: 'royal', description: '苏门四学士，婉约词宗' },
    { id: 'chaobuzhi', name: '晁补之', fullName: '无咎', title: '晁补之', group: 'royal', description: '苏门四学士' },
    { id: 'zhanglei', name: '张耒', fullName: '文潜', title: '张耒', group: 'royal', description: '苏门四学士' },
    { id: 'suzhe', name: '苏辙', fullName: '子由', title: '苏辙', group: 'royal', description: '苏轼之弟，唐宋八大家' },
    { id: 'ouyangxiu', name: '欧阳修', fullName: '醉翁', title: '欧阳修', group: 'emperor', description: '北宋文坛领袖，苏轼恩师' },
    { id: 'wanganshi', name: '王安石', fullName: '半山', title: '王安石', group: 'emperor', description: '北宋宰相，政治家诗人' },
    { id: 'fayin', name: '佛印', fullName: '了元', title: '佛印', group: 'other', description: '金山寺住持，苏轼方外之交' },
    { id: 'meiyao', name: '梅尧臣', fullName: '圣俞', title: '梅尧臣', group: 'official', description: '宋诗开山祖师' },
    { id: 'zenggong', name: '曾巩', fullName: '子固', title: '曾巩', group: 'official', description: '唐宋八大家，王安石好友' },
    { id: 'luyou', name: '陆游', fullName: '放翁', title: '陆游', group: 'emperor', description: '南宋诗坛巨擘' },
    { id: 'yangwanli', name: '杨万里', fullName: '诚斋', title: '杨万里', group: 'royal', description: '中兴四大诗人' },
    { id: 'fanchengda', name: '范成大', fullName: '石湖居士', title: '范成大', group: 'royal', description: '南宋中兴四大家' },
    { id: 'xinqiji', name: '辛弃疾', fullName: '稼轩', title: '辛弃疾', group: 'emperor', description: '豪放词派代表' },
    { id: 'liqingzhao', name: '李清照', fullName: '易安居士', title: '李清照', group: 'royal', description: '婉约词宗，千古第一才女' },
    { id: 'chenshidao', name: '陈师道', fullName: '后山', title: '陈师道', group: 'official', description: '江西诗派，黄庭坚弟子' },
    { id: 'yanjia', name: '晏几道', fullName: '小山', title: '晏几道', group: 'royal', description: '北宋词人，晏殊之子' },
    { id: 'zhoubangyan', name: '周邦彦', fullName: '清真居士', title: '周邦彦', group: 'official', description: '词中老杜，格律派宗主' },
    { id: 'jiangkui', name: '姜夔', fullName: '白石道人', title: '姜夔', group: 'official', description: '南宋词人，自度曲大师' },
    { id: 'wengjuan', name: '翁卷', fullName: '灵舒', title: '翁卷', group: 'other', description: '永嘉四灵' },
    { id: 'zhaoshi', name: '赵师秀', fullName: '紫芝', title: '赵师秀', group: 'other', description: '永嘉四灵' },
    { id: 'xuji', name: '徐玑', fullName: '文渊', title: '徐玑', group: 'other', description: '永嘉四灵' },
    { id: 'xuzhao', name: '徐照', fullName: '道晖', title: '徐照', group: 'other', description: '永嘉四灵' },
    { id: 'wen', name: '文天祥', fullName: '履善', title: '文天祥', group: 'enemy', description: '南宋民族英雄，诗人' },
    { id: 'yuan', name: '元好问', fullName: '裕之', title: '元好问', group: 'other', description: '金末元初文坛盟主' },
    { id: 'lin', name: '林逋', fullName: '君复', title: '林逋', group: 'other', description: '梅妻鹤子，隐逸诗人' },
    { id: 'yan', name: '晏殊', fullName: '同叔', title: '晏殊', group: 'official', description: '北宋宰相，婉约词先驱' },
    { id: 'liu', name: '柳永', fullName: '耆卿', title: '柳永', group: 'official', description: '北宋著名词人' },
    { id: 'shao', name: '邵雍', fullName: '尧夫', title: '邵雍', group: 'other', description: '北宋理学家诗人' },
    { id: 'cheng', name: '程颢', fullName: '伯淳', title: '程颢', group: 'other', description: '北宋理学家' },
    { id: 'sima', name: '司马光', fullName: '君实', title: '司马光', group: 'official', description: '史学家，王安石政敌' },
    { id: 'fan', name: '范仲淹', fullName: '希文', title: '范仲淹', group: 'official', description: '北宋名臣，政治家诗人' },
  ],
  relations: [
    // 苏轼核心圈层（频次高，距离近）
    { id: 'r1', from: 'sushi', to: 'huangtingjian', type: 'other', typeLabel: '唱和', description: '诗词唱和 186 首', count: 186 },
    { id: 'r2', from: 'sushi', to: 'suzhe', type: 'brother', typeLabel: '兄弟', description: '兄弟唱和', count: 120 },
    { id: 'r3', from: 'sushi', to: 'qin', type: 'other', typeLabel: '师生', description: '师生唱和', count: 95 },
    { id: 'r4', from: 'sushi', to: 'fayin', type: 'other', typeLabel: '方外', description: '禅诗往来', count: 78 },
    { id: 'r5', from: 'sushi', to: 'ouyangxiu', type: 'other', typeLabel: '师生', description: '欧阳修提携苏轼', count: 65 },
    { id: 'r6', from: 'sushi', to: 'wanganshi', type: 'enemy', typeLabel: '政敌', description: '政见不同但诗词互敬', count: 42 },
    { id: 'r7', from: 'sushi', to: 'chaobuzhi', type: 'other', typeLabel: '师生', description: '苏门四学士', count: 55 },
    { id: 'r8', from: 'sushi', to: 'zhanglei', type: 'other', typeLabel: '师生', description: '苏门四学士', count: 48 },
    { id: 'r9', from: 'sushi', to: 'zenggong', type: 'other', typeLabel: '同僚', description: '同年进士，互相推重', count: 30 },
    { id: 'r10', from: 'sushi', to: 'meiyao', type: 'other', typeLabel: '前辈', description: '梅尧臣前辈', count: 25 },

    // 黄庭坚圈层
    { id: 'r11', from: 'huangtingjian', to: 'chenshidao', type: 'other', typeLabel: '师生', description: '江西诗派传承', count: 72 },
    { id: 'r12', from: 'huangtingjian', to: 'chaobuzhi', type: 'other', typeLabel: '同门', description: '苏门同游', count: 35 },

    // 南宋中兴
    { id: 'r13', from: 'luyou', to: 'yangwanli', type: 'other', typeLabel: '唱和', description: '中兴诗人唱和', count: 88 },
    { id: 'r14', from: 'luyou', to: 'fanchengda', type: 'other', typeLabel: '唱和', description: '同为中兴四大家', count: 76 },
    { id: 'r15', from: 'luyou', to: 'xinqiji', type: 'other', typeLabel: '唱和', description: '爱国诗人唱和', count: 55 },
    { id: 'r16', from: 'luyou', to: 'sushi', type: 'other', typeLabel: '宗仰', description: '陆游宗仰苏轼', count: 40 },
    { id: 'r17', from: 'yangwanli', to: 'fanchengda', type: 'other', typeLabel: '唱和', description: '杨万里与范成大', count: 62 },

    // 晏几道与婉约
    { id: 'r18', from: 'yanjia', to: 'liqingzhao', type: 'other', typeLabel: '同派', description: '婉约词风', count: 28 },
    { id: 'r19', from: 'liqingzhao', to: 'sushi', type: 'other', typeLabel: '唱和', description: '李清照评论苏轼词', count: 18 },

    // 北宋政坛
    { id: 'r20', from: 'ouyangxiu', to: 'meiyao', type: 'other', typeLabel: '好友', description: '欧阳修与梅尧臣', count: 110 },
    { id: 'r21', from: 'ouyangxiu', to: 'wanganshi', type: 'other', typeLabel: '师生', description: '欧阳修提携王安石', count: 50 },
    { id: 'r22', from: 'wanganshi', to: 'zenggong', type: 'other', typeLabel: '好友', description: '王安石与曾巩同乡好友', count: 58 },
    { id: 'r23', from: 'wanganshi', to: 'sima', type: 'enemy', typeLabel: '政敌', description: '变法之争', count: 35 },
    { id: 'r24', from: 'fan', to: 'ouyangxiu', type: 'other', typeLabel: '同僚', description: '范仲淹提拔欧阳修', count: 45 },

    // 永嘉四灵
    { id: 'r25', from: 'wengjuan', to: 'zhaoshi', type: 'other', typeLabel: '同派', description: '永嘉四灵', count: 30 },
    { id: 'r26', from: 'zhaoshi', to: 'xuji', type: 'other', typeLabel: '同派', description: '永嘉四灵', count: 28 },
    { id: 'r27', from: 'xuji', to: 'xuzhao', type: 'other', typeLabel: '同派', description: '永嘉四灵', count: 25 },
    { id: 'r28', from: 'xuzhao', to: 'wengjuan', type: 'other', typeLabel: '同派', description: '永嘉四灵', count: 22 },

    // 理学
    { id: 'r29', from: 'shao', to: 'cheng', type: 'other', typeLabel: '理学', description: '北宋五子', count: 20 },
    { id: 'r30', from: 'cheng', to: 'wanganshi', type: 'other', typeLabel: '论学', description: '理学与变法', count: 15 },

    // 词坛
    { id: 'r31', from: 'zhoubangyan', to: 'jiangkui', type: 'other', typeLabel: '传承', description: '格律词派传承', count: 32 },
    { id: 'r32', from: 'jiangkui', to: 'xinqiji', type: 'other', typeLabel: '唱和', description: '姜夔与辛弃疾', count: 28 },
    { id: 'r33', from: 'liu', to: 'yan', type: 'other', typeLabel: '影响', description: '柳永影响晏殊', count: 20 },
    { id: 'r34', from: 'yan', to: 'yanjia', type: 'father', typeLabel: '父子', description: '晏殊与晏几道', count: 15 },

    // 跨时代
    { id: 'r35', from: 'wen', to: 'xinqiji', type: 'other', typeLabel: '宗仰', description: '文天祥宗仰辛弃疾', count: 12 },
    { id: 'r36', from: 'yuan', to: 'luyou', type: 'other', typeLabel: '宗仰', description: '元好问学陆游', count: 18 },
    { id: 'r37', from: 'lin', to: 'meiyao', type: 'other', typeLabel: '唱和', description: '林逋与梅尧臣', count: 22 },
    { id: 'r38', from: 'lin', to: 'ouyangxiu', type: 'other', typeLabel: '推重', description: '欧阳修推重林逋', count: 18 },
  ],
  events: [
    { id: 'e1', title: '欧阳修知贡举，苏轼中进士', timeNote: '嘉祐二年 1057', order: 1, description: '欧阳修主持礼部考试，苏轼、苏辙、曾巩等同榜及第，梅尧臣参与阅卷，一时名士云集。', relatedPeople: ['ouyangxiu', 'sushi', 'suzhe', 'zenggong', 'meiyao'], category: 'politics' },
    { id: 'e2', title: '苏门四学士拜入苏轼门下', timeNote: '元祐年间', order: 2, description: '黄庭坚、秦观、晁补之、张耒先后与苏轼相识，诗词唱和频繁，号称"苏门四学士"。', relatedPeople: ['sushi', 'huangtingjian', 'qin', 'chaobuzhi', 'zhanglei'], category: 'appointment' },
    { id: 'e3', title: '王安石变法，新旧党争', timeNote: '熙宁二年 1069', order: 3, description: '王安石推行新法，欧阳修、司马光反对，苏轼亦上书反对，政坛诗坛皆卷入漩涡。', relatedPeople: ['wanganshi', 'sushi', 'ouyangxiu', 'sima', 'zenggong'], category: 'politics' },
    { id: 'e4', title: '苏轼乌台诗案', timeNote: '元丰二年 1079', order: 4, description: '苏轼因诗文被劾入狱，苏辙上书愿代兄赎罪，黄庭坚、张耒等皆受牵连贬谪。', relatedPeople: ['sushi', 'suzhe', 'huangtingjian', 'zhanglei'], category: 'punishment' },
    { id: 'e5', title: '苏轼与佛印禅诗唱和', timeNote: '元丰年间', order: 5, description: '苏轼谪居黄州、庐山期间，与金山寺佛印禅师以禅诗相往还，留下诸多机锋妙对。', relatedPeople: ['sushi', 'fayin'], category: 'ritual' },
    { id: 'e6', title: '黄庭坚创江西诗派', timeNote: '崇宁年间', order: 6, description: '黄庭坚自成一家，陈师道等追随，形成以杜甫为宗的江西诗派，影响南宋诗风。', relatedPeople: ['huangtingjian', 'chenshidao', 'sushi'], category: 'politics' },
    { id: 'e7', title: '陆游杨万里范成大中兴诗坛', timeNote: '绍兴至绍熙年间', order: 7, description: '南宋中兴，陆游、杨万里、范成大各开生面，陆游学苏轼豪放，杨万里创诚斋体。', relatedPeople: ['luyou', 'yangwanli', 'fanchengda', 'sushi'], category: 'politics' },
    { id: 'e8', title: '辛弃疾姜夔词坛双璧', timeNote: '淳熙年间', order: 8, description: '辛弃疾以豪放词抒写恢复之志，姜夔以清空骚雅自度新腔，两人相与唱和。', relatedPeople: ['xinqiji', 'jiangkui', 'luyou'], category: 'politics' },
    { id: 'e9', title: '李清照《词论》评苏轼', timeNote: '南渡前后', order: 9, description: '李清照作《词论》，批评苏轼词"不协音律"，然二人实有词学往来。', relatedPeople: ['liqingzhao', 'sushi'], category: 'other' },
    { id: 'e10', title: '永嘉四灵反江西诗派', timeNote: '南宋中叶', order: 10, description: '翁卷、赵师秀、徐玑、徐照以晚唐贾岛、姚合为宗，以白描山水田园反对江西诗派。', relatedPeople: ['wengjuan', 'zhaoshi', 'xuji', 'xuzhao', 'huangtingjian'], category: 'politics' },
    { id: 'e11', title: '范仲淹庆历新政', timeNote: '庆历三年 1043', order: 11, description: '范仲淹推行新政，欧阳修积极参与，新政失败后诸人外贬，诗文中多愤懑之气。', relatedPeople: ['fan', 'ouyangxiu', 'wanganshi'], category: 'politics' },
    { id: 'e12', title: '柳永卒，苏轼继起词坛', timeNote: '皇祐五年 1053', order: 12, description: '柳永卒，慢词发展至高峰。苏轼以诗为词，开豪放一派，李清照、周邦彦各创新风。', relatedPeople: ['liu', 'sushi', 'liqingzhao', 'zhoubangyan'], category: 'politics' },
  ],
};

export const songText = `北宋仁宗嘉祐二年（1057），欧阳修知贡举，苏轼、苏辙、曾巩同榜及第。欧阳修一见苏轼文章，叹曰："老夫当避此人出一头地。"苏轼兄弟入京，声名鹊起。

苏轼于神宗熙宁年间反对王安石变法，外放杭州、密州、徐州、湖州。元丰二年（1079），御史台弹劾苏轼诗文中讥讽朝政，下御史台狱，史称"乌台诗案"。苏辙上书愿纳还官职为兄赎罪。王安石亦上言"岂有圣世而杀才士乎？"苏轼终贬黄州。

黄州期间，苏轼与金山寺佛印了元禅师以禅诗相往还。佛印每以机锋试之，苏轼亦以妙对相酬。二人诗偈往来，传为佳话。

元祐年间，高太后临朝，苏轼还朝，黄庭坚、秦观、晁补之、张耒皆聚于京师，诗词唱和不绝，世称"苏门四学士"。黄庭坚尤与苏轼投契，二人唱和诗凡百余首。后黄庭坚自成江西诗派，陈师道师事之。

南宋绍兴年间，陆游出，学苏轼豪放，诗词万余首。杨万里创"诚斋体"，范成大擅田园诗，三人并称"中兴四大诗人"。辛弃疾以豪放词鸣于世，姜夔以清空骚雅自度新腔，二人相与唱和。

李清照作《词论》，谓苏轼词"句读不葺之诗耳，又往往不协音律"。然李清照词风实亦受苏轼影响，二人虽不见面，实有词学往来。

永嘉翁卷、赵师秀、徐玑、徐照，称"永嘉四灵"，以晚唐贾岛、姚合为宗，反对江西诗派之粗硬，以白描山水田园为尚。

范仲淹庆历新政，欧阳修佐之。新政失败，范、欧皆外贬。欧阳修于滁州作《醉翁亭记》，寄情山水。王安石后亦推行新法，司马光、苏轼反对，新旧党争延绵数十年，诗人或升或黜，皆系于政治漩涡。

柳永以慢词擅场，"凡有井水处，皆能歌柳词"。苏轼继起，以诗为词，"一洗绮罗香泽之态"。晏几道承父晏殊之学，小令精工。周邦彦以音律见长，号"词中老杜"。姜夔承周邦彦格律，又自度新腔，为南宋格律词宗主。`;
