/* 浏览器直接加载本文件即可使用 Kitchen，无需构建或联网。 */
(() => {
  "use strict";

  const ingredients = [
    { name: "番茄", emoji: "🍅", category: "蔬菜", aliases: ["西红柿", "洋柿子"] },
    { name: "鸡蛋", emoji: "🥚", category: "肉蛋", aliases: ["蛋", "鸡子"] },
    { name: "土豆", emoji: "🥔", category: "蔬菜", aliases: ["马铃薯", "洋芋"] },
    { name: "青椒", emoji: "🫑", category: "蔬菜", aliases: ["菜椒", "绿甜椒", "柿子椒", "灯笼椒"] },
    { name: "面条", emoji: "🍜", category: "主食", aliases: ["挂面", "鲜面条", "手擀面"] },
    { name: "米饭", emoji: "🍚", category: "主食", aliases: ["熟米饭", "白米饭", "剩米饭"] },
    { name: "豆腐", emoji: "🫘", category: "豆制品", aliases: ["老豆腐", "北豆腐", "硬豆腐"] },
    { name: "黄瓜", emoji: "🥒", category: "蔬菜", aliases: ["青瓜"] },
    { name: "猪肉", emoji: "🥩", category: "肉蛋", aliases: ["猪瘦肉", "瘦肉", "猪里脊", "猪肉丝", "猪肉末", "猪肉馅"] },
    { name: "香菇", emoji: "🍄", category: "菌菇", aliases: ["鲜香菇", "冬菇", "花菇"] },
    { name: "青菜", emoji: "🥬", category: "蔬菜", aliases: ["小白菜", "上海青", "小油菜", "油菜"] },
    { name: "胡萝卜", emoji: "🥕", category: "蔬菜", aliases: ["红萝卜", "胡罗卜"] },
    { name: "西兰花", emoji: "🥦", category: "蔬菜", aliases: ["西蓝花", "绿花椰菜", "青花菜"] },
    { name: "虾仁", emoji: "🦐", category: "水产", aliases: ["虾", "鲜虾", "去壳虾", "虾肉"] },
    { name: "生菜", emoji: "🥬", category: "蔬菜", aliases: ["球生菜", "罗马生菜", "叶用莴苣"] },
    { name: "大蒜", emoji: "🧄", category: "蔬菜", aliases: ["蒜", "蒜头", "蒜瓣", "蒜末"] },
    { name: "芹菜", emoji: "🌿", category: "蔬菜", aliases: ["西芹", "香芹", "旱芹"] },
    { name: "牛肉", emoji: "🥩", category: "肉蛋", aliases: ["牛里脊", "牛肉片", "牛肉末", "牛肉馅"] },
    { name: "彩椒", emoji: "🫑", category: "蔬菜", aliases: ["甜椒", "红甜椒", "黄甜椒", "彩色甜椒"] },
    { name: "鸡肉", emoji: "🍗", category: "肉蛋", aliases: ["鸡胸肉", "鸡腿肉", "去骨鸡肉", "鸡丁"] },
    { name: "茄子", emoji: "🍆", category: "蔬菜", aliases: ["长茄子", "紫茄子", "圆茄子"] },
    { name: "豆角", emoji: "🫛", category: "蔬菜", aliases: ["四季豆", "菜豆", "芸豆角"] },
    { name: "花菜", emoji: "🥦", category: "蔬菜", aliases: ["菜花", "花椰菜", "有机花菜"] },
    { name: "玉米", emoji: "🌽", category: "蔬菜", aliases: ["玉米粒", "玉米棒", "甜玉米", "苞米"] },
    { name: "排骨", emoji: "🍖", category: "肉蛋", aliases: ["猪小排", "猪排骨", "肋排"] },
    { name: "冬瓜", emoji: "🍈", category: "蔬菜", aliases: ["白冬瓜", "冬瓜块"] },
    { name: "海带", emoji: "🌊", category: "水产", aliases: ["海带结", "海带丝", "昆布"] },
    { name: "紫菜", emoji: "🌊", category: "水产", aliases: ["干紫菜", "汤用紫菜"] },
    { name: "白萝卜", emoji: "🌱", category: "蔬菜", aliases: ["白罗卜", "白玉萝卜"] },
    { name: "南瓜", emoji: "🎃", category: "蔬菜", aliases: ["老南瓜", "贝贝南瓜", "倭瓜"] },
    { name: "小米", emoji: "🌾", category: "主食", aliases: ["黄小米", "食用小米"] },
    { name: "菠菜", emoji: "🥬", category: "蔬菜", aliases: ["赤根菜", "嫩菠菜"] },
    { name: "大白菜", emoji: "🥬", category: "蔬菜", aliases: ["白菜", "黄芽白", "结球白菜"] },
    { name: "粉条", emoji: "🍜", category: "主食", aliases: ["红薯粉条", "地瓜粉条", "土豆粉条"] },
    { name: "红薯", emoji: "🍠", category: "蔬菜", aliases: ["地瓜", "番薯", "甘薯"] },
    { name: "大米", emoji: "🌾", category: "主食", aliases: ["生米", "生大米", "粳米", "籼米"] },
    { name: "吐司", emoji: "🍞", category: "主食", aliases: ["切片面包", "方包", "土司"] },
    { name: "木耳", emoji: "🍄", category: "菌菇", aliases: ["黑木耳", "云耳"] },
    { name: "金枪鱼罐头", emoji: "🥫", category: "水产", aliases: ["吞拿鱼罐头", "水浸金枪鱼", "油浸金枪鱼"] },
    { name: "卷饼", emoji: "🫓", category: "主食", aliases: ["小麦饼皮", "墨西哥饼皮", "薄饼皮"] },
    { name: "洋葱", emoji: "🧅", category: "蔬菜", aliases: ["圆葱", "洋葱头", "紫皮洋葱"] },
    { name: "面粉", emoji: "🌾", category: "主食", aliases: ["中筋面粉", "小麦粉", "普通面粉"] },
    { name: "意大利面", emoji: "🍝", category: "主食", aliases: ["意面", "意粉", "直身意面"] },
    { name: "包菜", emoji: "🥬", category: "蔬菜", aliases: ["卷心菜", "圆白菜", "甘蓝", "牛心菜", "高丽菜"] },
    { name: "米粉", emoji: "🍜", category: "主食", aliases: ["干米粉", "米线", "细米粉", "米粉条"] }
  ];

  const recipes = [
    {
      id: "tomato-egg",
      name: "番茄炒蛋",
      kind: "小炒煎菜",
      description: "嫩滑的蛋块裹着酸甜番茄汁，留一点汤汁拌饭刚刚好。",
      category: "家常小炒",
      minutes: 15,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "番茄", amount: "2 个" }, { name: "鸡蛋", amount: "3 个" }],
      seasonings: [{ name: "食用油", amount: "1 汤匙" }, { name: "盐", amount: "约半茶匙" }],
      steps: [
        "番茄洗净去蒂，切成小块。鸡蛋打入碗中，加一小撮盐，搅打至蛋白和蛋黄混匀。",
        "锅中倒入一半油，中火烧热后倒入蛋液。待底层定形，用锅铲轻推成大块，盛出备用。",
        "加入余油和番茄，撒入剩余的盐，翻炒 2～3 分钟。待番茄变软出汁，倒回蛋块。",
        "轻轻翻匀，再煮约 1 分钟。待蛋块熟透、表面裹上番茄汁即可盛盘。"
      ]
    },
    {
      id: "pepper-potato",
      name: "青椒土豆丝",
      kind: "小炒煎菜",
      description: "细细的土豆丝配上清香青椒，口感爽脆，锅边醋香轻盈。",
      category: "家常小炒",
      minutes: 15,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "青椒", amount: "1 个" }, { name: "土豆", amount: "2 个中等大小" }],
      seasonings: [{ name: "食用油", amount: "1 汤匙" }, { name: "盐", amount: "约半茶匙" }, { name: "米醋", amount: "1 茶匙" }],
      steps: [
        "土豆去皮，先切薄片再切成粗细一致的细丝，用清水冲去表面淀粉，沥干。青椒去籽切丝。",
        "中大火热锅，加油后倒入土豆丝，翻炒约 3 分钟。若锅底发干，沿锅边少量淋水。",
        "加入青椒丝和盐，翻炒约 2 分钟，直到土豆丝熟透、青椒断生。",
        "沿锅边淋入米醋，快速翻匀后立即出锅，保留爽脆口感。"
      ]
    },
    {
      id: "tomato-noodles",
      name: "番茄鸡蛋面",
      kind: "主食早餐",
      description: "先炒出浓郁番茄汤底，再下细面和蛋块，一碗热乎又鲜甜。",
      category: "面食主食",
      minutes: 20,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "番茄", amount: "2 个" }, { name: "鸡蛋", amount: "2 个" }, { name: "面条", amount: "干面 160 克" }],
      seasonings: [{ name: "食用油", amount: "1 汤匙" }, { name: "盐", amount: "约半茶匙" }],
      steps: [
        "番茄去蒂切小块，鸡蛋打散。锅里放一半油，中火将蛋液炒成刚定形的小块，盛出。",
        "用余油炒番茄，加一小撮盐，炒 2～3 分钟至软烂。倒入约 900 毫升清水，大火煮开。",
        "放入面条，用筷子轻轻拨散。按面条包装建议的时间煮至熟透，期间翻动几次防止粘连。",
        "放回炒好的蛋块，加入剩余的盐，滚煮约 1 分钟，连面带汤盛入碗中。"
      ]
    },
    {
      id: "fried-rice",
      name: "鸡蛋炒饭",
      kind: "主食早餐",
      description: "蛋香渗进每一口米饭，粒粒分明，十来分钟便能端上桌。",
      category: "米饭主食",
      minutes: 10,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "鸡蛋", amount: "2 个" }, { name: "米饭", amount: "熟饭 2 碗" }],
      seasonings: [{ name: "食用油", amount: "1 汤匙" }, { name: "盐", amount: "约三分之一茶匙" }],
      steps: [
        "将熟米饭轻轻拨散。鸡蛋打入碗中，加一小撮盐打匀。",
        "用中火烧热油，倒入蛋液。待底层凝固，用铲子划散，炒成小块。",
        "加入米饭，用铲背轻压结块，再转中大火持续翻炒约 3 分钟。",
        "待整锅米饭热透、颗粒松散，均匀撒入余盐，翻匀即可。"
      ]
    },
    {
      id: "tofu",
      name: "香煎豆腐",
      kind: "小炒煎菜",
      description: "豆腐两面煎出金黄薄壳，吸饱鲜香酱汁，外酥里嫩。",
      category: "煎烤小菜",
      minutes: 20,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "豆腐", amount: "老豆腐 350 克" }],
      seasonings: [{ name: "食用油", amount: "1 汤匙" }, { name: "生抽", amount: "1 汤匙" }, { name: "白糖", amount: "半茶匙" }],
      steps: [
        "把老豆腐切成约 1 厘米厚的片，用厨房纸轻轻吸干表面水分。将生抽、白糖与 3 汤匙清水调匀。",
        "平底锅中火加热，倒油铺匀，单层放入豆腐。先煎约 4 分钟，待底面金黄再翻动。",
        "将另一面也煎至金黄，转小火，沿锅边倒入调好的酱汁。",
        "轻晃锅子使豆腐均匀入味，煨 1～2 分钟至汁水变少，盛出装盘。"
      ]
    },
    {
      id: "cucumber-egg",
      name: "黄瓜炒蛋",
      kind: "小炒煎菜",
      description: "黄瓜片的清脆衬出蛋块的蓬松，只需一点盐就很鲜。",
      category: "家常小炒",
      minutes: 10,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "黄瓜", amount: "1 根" }, { name: "鸡蛋", amount: "3 个" }],
      seasonings: [{ name: "食用油", amount: "1 汤匙" }, { name: "盐", amount: "约三分之一茶匙" }],
      steps: [
        "黄瓜洗净后纵向对半切开，斜切成薄片。鸡蛋加一小撮盐打匀。",
        "中火热锅，倒入一半油，将蛋液炒成嫩蛋块，盛出备用。",
        "加入余油，放入黄瓜片和余盐，大火翻炒约 1 分钟，至黄瓜颜色变亮、边缘略软。",
        "将蛋块倒回锅中，再翻炒约 1 分钟，待蛋块完全熟透即可装盘。"
      ]
    },
    {
      id: "pepper-pork",
      name: "青椒炒肉丝",
      kind: "小炒煎菜",
      description: "青椒清香和肉丝的酱香在热锅里交融，鲜嫩又下饭。",
      category: "家常小炒",
      minutes: 25,
      difficulty: "适中",
      servings: 2,
      ingredients: [{ name: "青椒", amount: "2 个" }, { name: "猪肉", amount: "猪瘦肉 200 克" }],
      seasonings: [{ name: "食用油", amount: "1 汤匙" }, { name: "生抽", amount: "1 汤匙" }, { name: "淀粉", amount: "1 茶匙" }],
      steps: [
        "青椒去籽切丝。猪瘦肉切成约 3 毫米粗的细丝，加入一半生抽、淀粉和 1 汤匙水，抓匀腌约 8 分钟。",
        "热锅倒油，放入肉丝摊开。待底面略微定形再拨散，中大火翻炒至肉丝均匀变色。",
        "加入青椒丝，继续翻炒 2～3 分钟。若锅底变干，可加入 1 汤匙水。",
        "加入剩余生抽，翻炒至最厚的肉丝中心也熟透、青椒断生，再盛出。"
      ]
    },
    {
      id: "mushroom-greens",
      name: "香菇炒青菜",
      kind: "小炒煎菜",
      description: "先将香菇煸出香气，再快炒青菜，鲜甜多汁又清爽。",
      category: "家常小炒",
      minutes: 15,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "香菇", amount: "鲜香菇 5 朵" }, { name: "青菜", amount: "250 克" }],
      seasonings: [{ name: "食用油", amount: "1 汤匙" }, { name: "盐", amount: "约三分之一茶匙" }],
      steps: [
        "香菇洗净，去掉较硬的柄根，切成薄片。青菜逐叶洗净，菜梗与菜叶分开放。",
        "锅中加油，中火将香菇炒约 3 分钟，直到变软并散发香气。",
        "倒入菜梗，翻炒 1～2 分钟，再加入菜叶和盐。若食材较干，淋入少许清水。",
        "大火翻匀，炒至叶片刚软、菜梗熟透时立即盛盘。"
      ]
    },
    {
      id: "potato-stew",
      name: "土豆炖胡萝卜",
      kind: "焖炖",
      description: "土豆软糯、胡萝卜清甜，小火慢炖让汤汁自然变浓。",
      category: "炖煮菜",
      minutes: 30,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "土豆", amount: "2 个中等大小" }, { name: "胡萝卜", amount: "1 根" }],
      seasonings: [{ name: "食用油", amount: "2 茶匙" }, { name: "生抽", amount: "1 汤匙" }, { name: "盐", amount: "1 小撮" }],
      steps: [
        "土豆和胡萝卜洗净去皮，切成约 2 厘米见方的小块。土豆先用清水冲去表面淀粉。",
        "中火热锅加油，先炒胡萝卜 2 分钟，再加入土豆翻炒，淋入生抽炒匀。",
        "倒入刚好没过食材的水，煮开后盖盖转小火炖 15～18 分钟，直到筷子能轻松穿过土豆和胡萝卜。",
        "揭盖，加盐调味，转中大火轻轻翻动收汁，待汤汁变浓后出锅。"
      ]
    },
    {
      id: "broccoli-shrimp",
      name: "西兰花炒虾仁",
      kind: "小炒煎菜",
      category: "小炒煎菜",
      description: "虾仁弹嫩，西兰花的小花冠裹住一层清亮薄芡。",
      minutes: 20,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "西兰花", amount: "250 克" }, { name: "虾仁", amount: "去壳净重 160 克" }],
      seasonings: [{ name: "食用油", amount: "2 茶匙" }, { name: "盐", amount: "约三分之一茶匙" }, { name: "淀粉", amount: "1 茶匙" }],
      steps: [
        "西兰花切成大小接近的小朵。虾仁去虾线、擦干，用少许盐和一半淀粉拌匀。",
        "水烧开，下西兰花煮约 90 秒，捞出沥水。将余下淀粉和 3 汤匙清水混合。",
        "热锅倒油，放虾仁摊开煎，再翻炒至中心不透明。加入西兰花、余盐翻匀。",
        "将淀粉水重新搅匀，沿锅边倒入，炒到汁水清亮、薄薄挂在食材上即可。"
      ]
    },
    {
      id: "garlic-lettuce",
      name: "蒜香生菜",
      kind: "小炒煎菜",
      category: "小炒煎菜",
      description: "蒜末在热油里先煸香，再下菜叶，大火快炒留下鲜脆口感。",
      minutes: 10,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "生菜", amount: "300 克" }, { name: "大蒜", amount: "3 瓣" }],
      seasonings: [{ name: "食用油", amount: "2 茶匙" }, { name: "盐", amount: "约四分之一茶匙" }],
      steps: [
        "生菜掰开洗净，沥干水分，较大的叶片撕成两半。大蒜切末。",
        "锅中加油，用中小火煸香蒜末，闻到蒜香就转大火。",
        "先下较厚的叶梗，翻炒约半分钟，再加入其余叶片。",
        "炒至菜叶刚变软，撒盐快速翻匀，趁叶梗仍脆时盛盘。"
      ]
    },
    {
      id: "celery-beef",
      name: "芹菜炒牛肉",
      kind: "小炒煎菜",
      category: "小炒煎菜",
      description: "逆纹切的牛肉片滑嫩，芹菜段清香爽脆。",
      minutes: 25,
      difficulty: "适中",
      servings: 2,
      ingredients: [{ name: "芹菜", amount: "200 克" }, { name: "牛肉", amount: "牛里脊 200 克" }],
      seasonings: [{ name: "食用油", amount: "1 汤匙" }, { name: "生抽", amount: "1 汤匙" }, { name: "淀粉", amount: "1 茶匙" }],
      steps: [
        "芹菜摘叶，粗茎削去老筋，斜切成段。牛肉逆着纹理切薄片。",
        "用一半生抽、淀粉和 1 汤匙水抓匀牛肉，静置约 8 分钟。",
        "热锅倒一半油，铺入牛肉，两面炒至变色后先盛出。用余油炒芹菜约 2 分钟。",
        "肉片回锅，加剩余生抽和 1 汤匙水，大火翻炒至牛肉熟透、芹菜仍脆。"
      ]
    },
    {
      id: "shrimp-egg",
      name: "滑蛋虾仁",
      kind: "小炒煎菜",
      category: "小炒煎菜",
      description: "大块软嫩的鸡蛋包住弹牙虾仁，小火轻推就能做出滑嫩口感。",
      minutes: 15,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "虾仁", amount: "去壳净重 150 克" }, { name: "鸡蛋", amount: "3 个" }],
      seasonings: [{ name: "食用油", amount: "2 茶匙" }, { name: "盐", amount: "约三分之一茶匙" }],
      steps: [
        "虾仁去虾线并吸干水分。鸡蛋加盐和 1 汤匙水打匀。",
        "不粘锅加油，中火炒虾仁，两面变色、中心不再透明后将火调小。",
        "倒入蛋液，待边缘凝固，用锅铲把外圈往中间轻推，让流动的蛋液铺回锅底。",
        "继续轻推至蛋液全部凝固、表面仍润泽时盛盘。"
      ]
    },
    {
      id: "chicken-pepper",
      name: "彩椒鸡丁",
      kind: "小炒煎菜",
      category: "小炒煎菜",
      description: "鸡丁先煎出微焦的边，再配红黄彩椒，甜脆多汁。",
      minutes: 25,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "彩椒", amount: "2 个小的，约 220 克" }, { name: "鸡肉", amount: "去骨鸡腿肉 220 克" }],
      seasonings: [{ name: "生抽", amount: "1 汤匙" }, { name: "食用油", amount: "1 汤匙" }, { name: "淀粉", amount: "1 茶匙" }],
      steps: [
        "鸡肉切成约 1.5 厘米的小丁，加一半生抽、淀粉和 1 汤匙水拌匀，腌 5 分钟。彩椒去籽切块。",
        "锅里倒油，鸡丁单层铺开，中火煎至底面上色，再翻面翻炒约 3 分钟。",
        "加入彩椒和余下生抽，沿锅边添 2 汤匙水，加盖焖约 2 分钟。",
        "揭盖炒干多余水分。切开最厚的鸡丁，确认中心熟透后盛盘。"
      ]
    },
    {
      id: "eggplant-braise",
      name: "家常烧茄子",
      kind: "焖炖",
      category: "焖炖",
      description: "茄子先蒸软，再用少量油和酱汁焖烧，软糯入味。",
      minutes: 25,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "茄子", amount: "2 根，约 350 克" }, { name: "大蒜", amount: "3 瓣" }],
      seasonings: [{ name: "食用油", amount: "2 茶匙" }, { name: "生抽", amount: "1 汤匙" }, { name: "米醋", amount: "1 茶匙" }, { name: "白糖", amount: "半茶匙" }],
      steps: [
        "茄子切成手指粗的条，大蒜切末。蒸锅水开后放入茄条，大火蒸约 8 分钟至微软。",
        "将生抽、米醋、白糖和 4 汤匙水调成汁。另起锅倒油，小火炒香蒜末。",
        "下茄条轻轻翻动，倒入调味汁，加盖中小火焖 3～4 分钟。",
        "揭盖，用锅铲轻推至汤汁收浓，茄条柔软入味后盛盘。"
      ]
    },
    {
      id: "green-bean-pork",
      name: "豆角炒肉末",
      kind: "小炒煎菜",
      category: "小炒煎菜",
      description: "肉末的酱香裹在豆角小段上，盛一勺就能拌进米饭。",
      minutes: 30,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "豆角", amount: "四季豆 250 克" }, { name: "猪肉", amount: "猪肉末 150 克" }],
      seasonings: [{ name: "食用油", amount: "1 汤匙" }, { name: "生抽", amount: "1 汤匙" }, { name: "盐", amount: "1 小撮" }],
      steps: [
        "四季豆去掉两头、撕去老筋，切成约 1 厘米的小段。猪肉剁成末。",
        "把豆角放入沸水中煮约 8 分钟，煮至熟软后捞出沥干。较老或较粗的豆角需延长煮制时间。",
        "热锅入油，倒入肉末，边炒边拨散至熟透，沿锅边淋入生抽。",
        "加入豆角和盐，炒 2～3 分钟，确保豆角完全熟透再出锅。"
      ]
    },
    {
      id: "cauliflower-pork",
      name: "干煸花菜",
      kind: "小炒煎菜",
      category: "小炒煎菜",
      description: "薄肉片煸出香气，花菜边缘略带焦色，口感干香。",
      minutes: 25,
      difficulty: "适中",
      servings: 2,
      ingredients: [{ name: "花菜", amount: "300 克" }, { name: "猪肉", amount: "带少许肥肉的猪肉 100 克" }],
      seasonings: [{ name: "食用油", amount: "1 茶匙" }, { name: "生抽", amount: "2 茶匙" }, { name: "盐", amount: "1 小撮" }],
      steps: [
        "花菜切成小朵，粗梗切薄片，洗净沥干。猪肉切薄片。",
        "炒锅下少许油，先用中火煸炒肉片至熟透、边缘微卷，盛出肉片，留下锅中油。",
        "下花菜翻炒 2 分钟，淋入 2 汤匙水，加盖中小火焖约 3 分钟至梗心熟透。",
        "揭盖，用中大火煸干水分，炒至边缘出现焦点。肉片回锅，加生抽和盐炒匀。"
      ]
    },
    {
      id: "mushroom-chicken",
      name: "香菇滑鸡",
      kind: "小炒煎菜",
      category: "小炒煎菜",
      description: "薄薄的淀粉锁住鸡肉的水分，鲜香菇炒出的汁水恰好裹住鸡片。",
      minutes: 25,
      difficulty: "适中",
      servings: 2,
      ingredients: [{ name: "香菇", amount: "鲜香菇 120 克" }, { name: "鸡肉", amount: "去骨鸡腿肉 240 克" }],
      seasonings: [{ name: "生抽", amount: "1 汤匙" }, { name: "淀粉", amount: "1 茶匙" }, { name: "食用油", amount: "1 汤匙" }],
      steps: [
        "鸡肉切成约半厘米厚的片，加入一半生抽、淀粉和 1 汤匙水抓匀，腌 5 分钟。香菇去硬柄切片。",
        "热锅倒油，下鸡片摊开，煎至表面定形后轻轻拨散。",
        "加入香菇炒至变软，淋入余下生抽和 3 汤匙水，盖锅焖 3～4 分钟。",
        "揭盖检查最厚的鸡片已熟透，翻炒到汁水刚能裹住肉片即可。"
      ]
    },
    {
      id: "corn-rib-soup",
      name: "玉米排骨汤",
      kind: "汤羹",
      category: "汤羹",
      description: "小排慢炖出清鲜的汤底，再加入甜玉米，汤里自带一丝回甜。",
      minutes: 75,
      difficulty: "简单",
      servings: 3,
      ingredients: [{ name: "玉米", amount: "甜玉米 1 根" }, { name: "排骨", amount: "猪小排 400 克" }],
      seasonings: [{ name: "生姜", amount: "3 片" }, { name: "盐", amount: "约半茶匙" }],
      steps: [
        "排骨用切好的小块，冷水下锅，煮开后再煮 2～3 分钟，捞出冲去浮沫。玉米切成小段。",
        "汤锅中放入排骨、姜片和约 1.3 升热水，大火烧开，撇去浮沫。",
        "转小火盖盖微沸约 35 分钟，加入玉米段，再炖 20 分钟。",
        "排骨炖至肉软、可轻松咬下时加盐调味；较大的排骨块可继续炖至软烂。"
      ]
    },
    {
      id: "winter-melon-shrimp",
      name: "冬瓜虾仁汤",
      kind: "汤羹",
      category: "汤羹",
      description: "冬瓜煮至半透明，最后放虾仁，汤色清亮又鲜甜。",
      minutes: 20,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "冬瓜", amount: "去皮去瓤后 300 克" }, { name: "虾仁", amount: "去壳净重 120 克" }],
      seasonings: [{ name: "生姜", amount: "2 片" }, { name: "食用油", amount: "1 茶匙" }, { name: "盐", amount: "约三分之一茶匙" }],
      steps: [
        "冬瓜去皮去瓤，切成约半厘米厚的片。虾仁去虾线，吸干表面水分。",
        "锅里加油，炒香姜片，放冬瓜翻炒约 1 分钟。",
        "倒入 650 毫升水，大火煮开后转中小火，煮 6～8 分钟，直到冬瓜边缘变透明。",
        "放入虾仁，煮至中心不透明，撒盐调味，趁热盛碗。"
      ]
    },
    {
      id: "kelp-tofu-soup",
      name: "海带豆腐汤",
      kind: "汤羹",
      category: "汤羹",
      description: "海带煮出的鲜味衬托嫩豆腐，少量姜片让汤味更清爽。",
      minutes: 25,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "海带", amount: "泡发好的海带 120 克" }, { name: "豆腐", amount: "200 克" }],
      seasonings: [{ name: "生姜", amount: "2 片" }, { name: "盐", amount: "约四分之一茶匙" }, { name: "香油", amount: "半茶匙" }],
      steps: [
        "海带洗净切成短条。如用干海带，先按包装说明泡发，再按泡发后的重量取用。",
        "豆腐切成约 2 厘米的小块。海带、姜片和 700 毫升水一同下锅，煮开后转中小火煮 10 分钟。",
        "轻轻放入豆腐，保持微沸再煮 5～6 分钟，让海带的鲜味融入汤中。",
        "尝过汤的咸淡再加盐，关火滴入香油，连汤带豆腐盛出。"
      ]
    },
    {
      id: "seaweed-egg-soup",
      name: "紫菜蛋花汤",
      kind: "汤羹",
      category: "汤羹",
      description: "把蛋液细细淋入微滚的汤，蛋花轻薄，紫菜鲜香。",
      minutes: 10,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "紫菜", amount: "干紫菜 5 克" }, { name: "鸡蛋", amount: "2 个" }],
      seasonings: [{ name: "盐", amount: "约三分之一茶匙" }, { name: "香油", amount: "半茶匙" }],
      steps: [
        "鸡蛋打入带嘴的小碗里，搅匀。按包装说明处理汤用紫菜，撕成小块。",
        "锅内煮开 650 毫升水，下紫菜，煮 1 分钟直到完全舒展。",
        "转中小火，使汤面微滚。把蛋液沿着锅面慢慢画圈淋入，稍等片刻再轻轻拨散。",
        "待蛋花全部凝固、汤重新微滚，加入盐和香油，盛碗。"
      ]
    },
    {
      id: "daikon-rib-soup",
      name: "白萝卜排骨汤",
      kind: "汤羹",
      category: "汤羹",
      description: "排骨先炖软，再放萝卜，清汤里能尝到萝卜的甘甜。",
      minutes: 75,
      difficulty: "简单",
      servings: 3,
      ingredients: [{ name: "白萝卜", amount: "1 小根，约 350 克" }, { name: "排骨", amount: "猪肋排 400 克" }],
      seasonings: [{ name: "生姜", amount: "3 片" }, { name: "盐", amount: "约半茶匙" }],
      steps: [
        "排骨冷水下锅，煮开后再煮 2～3 分钟，捞出并冲净浮沫。白萝卜去皮，切成约 3 厘米的滚刀块。",
        "另锅加入约 1.3 升热水，放入排骨和姜片，大火烧开，转小火盖盖炖约 35 分钟。",
        "加入萝卜，再炖 20～25 分钟，炖至萝卜半透明、筷子能轻松扎入，排骨肉也已软烂。",
        "加盐调味，再煮 1 分钟，捞出姜片即可分碗。"
      ]
    },
    {
      id: "pumpkin-congee",
      name: "南瓜小米粥",
      kind: "主食早餐",
      category: "主食早餐",
      description: "南瓜煮得绵软，轻轻压散就能使小米粥带上自然的金黄色。",
      minutes: 35,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "南瓜", amount: "去皮去籽后 180 克" }, { name: "小米", amount: "60 克" }],
      seasonings: [{ name: "清水", amount: "约 700 毫升" }],
      steps: [
        "小米放入细筛用水轻轻淘洗。南瓜去皮去籽，切成 1 厘米见方的小丁。",
        "将水烧开，放入小米和南瓜，轻轻搅拌，等锅中再次沸腾。",
        "调至小火，锅盖留缝，煮 22～25 分钟。中途轻搅几次，防止粘底。",
        "尝一粒小米，煮到柔软后，将部分南瓜压散拌入粥里。若粥过稠，添少量热水煮开。"
      ]
    },
    {
      id: "spinach-tofu-soup",
      name: "菠菜豆腐汤",
      kind: "汤羹",
      category: "汤羹",
      description: "豆腐先煮入味，菠菜最后下锅，碗里既有嫩叶又有滑软豆腐。",
      minutes: 15,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "菠菜", amount: "150 克" }, { name: "豆腐", amount: "200 克" }],
      seasonings: [{ name: "生姜", amount: "2 片" }, { name: "盐", amount: "约三分之一茶匙" }, { name: "香油", amount: "半茶匙" }],
      steps: [
        "菠菜洗净，烧一锅水，菠菜入沸水焯约半分钟，捞出沥水，切成短段。",
        "豆腐切小块。另起锅加 600 毫升水和姜片，煮开后放入豆腐。",
        "转小火煮 4～5 分钟，轻晃锅子以免豆腐碎裂。",
        "放入菠菜和盐，煮至重新沸腾，滴入香油后关火。"
      ]
    },
    {
      id: "potato-chicken",
      name: "土豆焖鸡",
      kind: "焖炖",
      category: "焖炖",
      description: "鸡块先煎香，再和土豆一起焖到软糯，收浓的酱汁很适合拌饭。",
      minutes: 35,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "土豆", amount: "2 个，约 300 克" }, { name: "鸡肉", amount: "去骨鸡腿肉 250 克" }],
      seasonings: [{ name: "食用油", amount: "2 茶匙" }, { name: "生抽", amount: "1 汤匙" }, { name: "生姜", amount: "3 片" }],
      steps: [
        "土豆去皮切成约 2 厘米的小块。鸡肉也切成相近大小，用厨房纸吸干表面水分。",
        "锅中放油、姜片和鸡块，中火煎炒至鸡块表面上色，放入土豆翻炒。",
        "淋入生抽，加热水至食材约八分高，大火煮开，盖锅转小火焖约 15 分钟。",
        "土豆能轻松扎透、最大块鸡肉中心熟透后，揭盖转中火收汁，轻轻翻匀。"
      ]
    },
    {
      id: "cabbage-vermicelli",
      name: "白菜炖粉条",
      kind: "焖炖",
      category: "焖炖",
      description: "白菜炖软后出甜汁，红薯粉条在汤底里慢慢吸味，柔韧爽滑。",
      minutes: 50,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "大白菜", amount: "350 克" }, { name: "粉条", amount: "干红薯粉条 80 克" }],
      seasonings: [{ name: "生抽", amount: "1 汤匙" }, { name: "食用油", amount: "2 茶匙" }, { name: "生姜", amount: "2 片" }, { name: "盐", amount: "1 小撮" }],
      steps: [
        "红薯粉条按包装说明提前泡软，剪成容易夹取的长度。白菜梗斜切成片，菜叶撕开。",
        "锅中放油、姜片，中火炒香后倒入白菜梗，炒约 2 分钟至边缘变软。",
        "放菜叶、生抽和约 400 毫升热水，煮开后加粉条，盖锅小火炖约 8～12 分钟。",
        "中途拨开粉条，汤少时添些热水。按包装时间煮到粉条柔软没有硬芯，加盐尝味后出锅。"
      ]
    },
    {
      id: "sweet-potato-rice",
      name: "红薯焖饭",
      kind: "主食早餐",
      category: "主食早餐",
      description: "红薯丁和生米一起焖熟，开盖时轻轻翻松，饭里便带上薯香。",
      minutes: 50,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "红薯", amount: "去皮净重 180 克" }, { name: "大米", amount: "生米 150 克" }],
      seasonings: [{ name: "清水", amount: "按电饭锅对应米量的水位线添加" }],
      steps: [
        "大米轻轻淘洗，沥水后放入电饭锅内胆，加入平时煮同量米饭所需的水。",
        "红薯去皮，切约 1.5 厘米的小丁，均匀铺在米上，无需搅动。",
        "合盖，选择普通煮饭程序，约需 30～40 分钟，以自家电饭锅的程序为准。",
        "程序结束后再焖 5 分钟。待红薯软透，从锅底轻轻翻松，避免把红薯压碎。"
      ]
    },
    {
      id: "lettuce-egg-sandwich",
      name: "生菜鸡蛋三明治",
      kind: "主食早餐",
      category: "主食早餐",
      description: "边缘微脆的吐司夹着煎蛋和生菜，切开就能看到清楚的层次。",
      minutes: 12,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "吐司", amount: "4 片" }, { name: "生菜", amount: "4 片叶" }, { name: "鸡蛋", amount: "2 个" }],
      seasonings: [{ name: "食用油", amount: "1 茶匙" }, { name: "盐", amount: "1 小撮" }, { name: "黑胡椒", amount: "少许" }],
      steps: [
        "生菜逐叶洗净并擦干水分。吐司放干锅中小火烘到两面略有脆感。",
        "同一只锅抹油，磕入鸡蛋，撒盐和黑胡椒。小火煎至底部定形，翻面将蛋白和蛋黄都煎熟。",
        "每片底层吐司依次放上生菜、煎蛋，再盖上另一片吐司，轻压定形。",
        "用锯齿刀将每份三明治对角切开，趁吐司仍脆时食用。"
      ]
    },
    {
      id: "cucumber-wood-ear",
      name: "黄瓜拌木耳",
      kind: "凉拌",
      category: "凉拌",
      description: "拍裂的黄瓜更容易吸收醋汁，配上爽弹的木耳，清脆开胃。",
      minutes: 20,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "黄瓜", amount: "1 根" }, { name: "木耳", amount: "已泡发黑木耳 120 克" }],
      seasonings: [{ name: "米醋", amount: "1 汤匙" }, { name: "生抽", amount: "2 茶匙" }, { name: "香油", amount: "半茶匙" }],
      steps: [
        "取已泡发的木耳，去掉硬根，洗净后撕成小朵。如从干木耳开始，按包装另计泡发时间。",
        "木耳下沸水煮 3～5 分钟，煮熟后用洁净凉开水过凉，充分沥干。",
        "黄瓜充分洗净，拍裂后切成小块，与木耳一起放入干净大碗。",
        "调匀米醋、生抽和香油，浇在食材上拌匀，静置约 3 分钟即可食用。"
      ]
    },
    {
      id: "tuna-corn-wrap",
      name: "金枪鱼玉米卷",
      kind: "主食早餐",
      category: "主食早餐",
      description: "沥干的金枪鱼与甜玉米粒拌成馅，裹在温热的饼皮里。",
      minutes: 15,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "金枪鱼罐头", amount: "沥干后 120 克" }, { name: "玉米", amount: "玉米粒 80 克" }, { name: "卷饼", amount: "可即食小麦饼皮 2 张" }],
      seasonings: [{ name: "蛋黄酱", amount: "1 汤匙" }, { name: "黑胡椒", amount: "少许" }],
      steps: [
        "玉米粒按包装说明煮熟，沥干晾至温热。罐装熟玉米粒只需沥干。",
        "金枪鱼沥干，用叉子拨散，与玉米粒、蛋黄酱和黑胡椒一起拌匀。",
        "饼皮按包装要求加热至柔软。把馅料分成两份，铺在两张饼皮靠近自己的一侧，两端留出空隙。",
        "两侧向内折，从近端卷紧。收口向下静置片刻，斜切成两段食用。"
      ]
    },
    {
      id: "beef-onion-rice",
      name: "洋葱牛肉盖饭",
      kind: "主食早餐",
      category: "主食早餐",
      description: "洋葱煮软后带出甜味，和薄牛肉一起连汁浇在热饭上。",
      minutes: 20,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "洋葱", amount: "1 个，约 180 克" }, { name: "牛肉", amount: "薄切牛肉片 220 克" }, { name: "米饭", amount: "熟米饭 2 碗" }],
      seasonings: [{ name: "食用油", amount: "1 茶匙" }, { name: "生抽", amount: "1 汤匙" }, { name: "白糖", amount: "半茶匙" }],
      steps: [
        "洋葱去皮，顺纹切成约半厘米宽的丝。牛肉逆纹切薄片，米饭加热至整碗热透。",
        "锅中加油，将洋葱用中火炒软，加入生抽、白糖和约 120 毫升水。",
        "盖锅小火煮 3 分钟，揭盖后把牛肉片逐片放进汤中，用筷子拨散。",
        "中火煮至肉片完全熟透、汤汁略浓。把牛肉、洋葱和汤汁均匀分到两碗热饭上。"
      ]
    },
    {
      id: "corn-egg-pancake",
      name: "玉米鸡蛋饼",
      kind: "主食早餐",
      category: "主食早餐",
      description: "玉米粒藏在薄薄的蛋面糊里，小火煎成两面金黄的小圆饼。",
      minutes: 20,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "玉米", amount: "玉米粒 100 克" }, { name: "鸡蛋", amount: "2 个" }, { name: "面粉", amount: "中筋面粉 60 克" }],
      seasonings: [{ name: "食用油", amount: "2 茶匙" }, { name: "盐", amount: "约四分之一茶匙" }],
      steps: [
        "玉米粒先煮熟沥干。将鸡蛋打散，加入面粉、盐和 3 汤匙水，搅成无干粉的面糊。",
        "拌入玉米粒。若面糊太厚，可再逐勺加水，调至能从勺中缓慢流下。",
        "平底锅抹薄油，中小火预热。每次舀一勺面糊，摊成约半厘米厚的小饼。",
        "煎约 2～3 分钟至底面金黄再翻面。另一面也煎黄、中心熟透后盛出，分批煎完。"
      ]
    },
    {
      id: "tomato-beef-pasta",
      name: "番茄牛肉意面",
      kind: "主食早餐",
      category: "主食早餐",
      description: "新鲜番茄炒成酱，和煸香的牛肉末一起裹在面条上。",
      minutes: 30,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "番茄", amount: "3 个，约 350 克" }, { name: "牛肉", amount: "牛肉末 180 克" }, { name: "意大利面", amount: "干意面 160 克" }],
      seasonings: [{ name: "橄榄油", amount: "1 汤匙" }, { name: "盐", amount: "适量" }, { name: "黑胡椒", amount: "少许" }],
      steps: [
        "番茄去蒂切小丁。锅中烧足量水，加少许盐，下意大利面，按包装时间煮，保留半杯煮面水。",
        "煮面同时，另一只锅放油，中火煸炒牛肉末，用锅铲拨散，炒至变色并略微上色。",
        "加入番茄丁和一小撮盐，炒软出汁后添少许煮面水，小火煮 6～8 分钟至牛肉熟透、酱汁浓稠。",
        "面条沥水后倒入酱锅，加黑胡椒翻拌约 1 分钟。若酱料太干，逐勺加入留下的煮面水。"
      ]
    },
    {
      id: "cabbage-noodles",
      name: "包菜炒面",
      kind: "主食早餐",
      category: "主食早餐",
      description: "包菜先炒出甜味，再和面条一起兜匀，每一口都有脆嫩菜丝。",
      minutes: 20,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "包菜", amount: "约 250 克" }, { name: "面条", amount: "干面 160 克" }],
      seasonings: [{ name: "食用油", amount: "1 汤匙" }, { name: "生抽", amount: "1 汤匙" }, { name: "米醋", amount: "1 茶匙" }],
      steps: [
        "包菜去硬芯，切成细丝。面条下沸水煮到刚刚熟、还保留韧劲，马上捞出沥水。",
        "将少许油拌入面条防粘。锅中倒入余油，中大火翻炒包菜丝约 2～3 分钟。",
        "待菜丝变软、边缘略有焦色，下入面条，加入生抽和 2 汤匙清水，用筷子挑散。",
        "大火翻炒到水分收干、面条均匀着色，沿锅边淋米醋，拌匀即出锅。"
      ]
    },
    {
      id: "rice-noodle-mushroom",
      name: "香菇青菜米粉",
      kind: "主食早餐",
      category: "主食早餐",
      description: "香菇片煸香后直接加水做汤底，烫入青菜和米粉就能开吃。",
      minutes: 25,
      difficulty: "简单",
      servings: 2,
      ingredients: [{ name: "香菇", amount: "鲜香菇 5 朵" }, { name: "青菜", amount: "150 克" }, { name: "米粉", amount: "细干米粉 150 克" }],
      seasonings: [{ name: "食用油", amount: "2 茶匙" }, { name: "生抽", amount: "2 茶匙" }, { name: "盐", amount: "1 小撮" }],
      steps: [
        "选用细条米粉，按包装说明泡软或煮至接近全熟，沥水。香菇去硬柄切片，青菜洗净，菜梗与菜叶分开。",
        "锅里放油，中火炒香菇，待切面微黄，倒入约 800 毫升水和生抽，烧开后煮 3 分钟。",
        "下青菜梗稍煮，再下备好的米粉，用筷子拨散，按包装说明煮至柔韧、无硬芯。",
        "最后加入青菜叶，煮至刚软，用盐调味，连汤带粉分入碗中。"
      ]
    }
  ].map(recipe => ({ ...recipe, image: "assets/art/" + recipe.id + ".webp" }));

  function cleanText(text) {
    return String(text ?? "").normalize("NFKC").trim().toLowerCase();
  }

  const ingredientNames = new Map();
  for (const item of ingredients) {
    for (const term of [item.name, ...item.aliases]) {
      ingredientNames.set(cleanText(term), item.name);
    }
  }

  function normalizeIngredient(text) {
    const term = cleanText(text);
    return ingredientNames.get(term) || term;
  }

  function searchIngredients(query) {
    const term = cleanText(query);
    return ingredients.filter(item =>
      [item.name, ...item.aliases].some(name => cleanText(name).includes(term))
    );
  }

  function selectedNames(selected) {
    const entries = typeof selected === "string"
      ? selected.split(/[、，,；;\s]+/u)
      : Array.from(selected || []);
    return new Set(entries.map(normalizeIngredient));
  }

  function evaluate(recipe, names) {
    const matched = [];
    const missing = [];
    for (const item of recipe.ingredients) {
      if (names.has(item.name)) matched.push(item.name);
      else missing.push(item.name);
    }
    return {
      recipe,
      matched,
      missing,
      percent: Math.round(100 * matched.length / recipe.ingredients.length)
    };
  }

  function matchRecipe(recipe, selected) {
    return evaluate(recipe, selectedNames(selected));
  }

  function matchRecipes(selected) {
    const names = selectedNames(selected);
    return recipes
      .map(recipe => evaluate(recipe, names))
      .filter(match => match.matched.length > 0)
      // 用分子交叉相乘比较原始覆盖率。稳定排序使同分菜谱保留上方顺序。
      .sort((a, b) => b.matched.length * a.recipe.ingredients.length
        - a.matched.length * b.recipe.ingredients.length);
  }

  globalThis.Kitchen = {
    ingredients,
    recipes,
    defaultIngredients: ["番茄", "鸡蛋", "土豆", "青椒"],
    normalizeIngredient,
    searchIngredients,
    matchRecipe,
    matchRecipes
  };
})();
