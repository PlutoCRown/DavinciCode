from .card import Card, 手牌
from .player import Player
from .random import random_instance
from .utils import shuffle

分配卡数量 = 24


class 达芬奇密码:
    def __init__(self, players):
        self.players = players
        self.hiddenCards = []
        self.currentIndex = 0
        self.nextIndex = 1
        self.isEnd = False
        self.turn = 0
        self.rightCount = 0

    def 发牌(self):
        randomCard = shuffle(Card.全部牌组.copy())
        # 26张牌
        # 2个人：每人 12 张牌，盖 2 个
        # 3个人：每人 8 张牌，盖 2 个
        # 4个人：每人 6 张牌，盖 2 个
        self.hiddenCards = randomCard[:2]
        perNumber = 分配卡数量 // len(self.players)

        for player in self.players:
            player.发牌(randomCard[:perNumber])
            randomCard = randomCard[perNumber:]

        for player in self.players:
            player.开局(self.players)

    def 下一步(self):
        """
        游戏下一步行动的方法
        处理玩家的指控和手牌揭露逻辑，并判断游戏是否结束
        """
        # 如果游戏已结束，则直接返回
        if self.isEnd:
            return

        self.turn += 1
        print(f"🔄 现在是第{self.turn}回合 {self.当前行动玩家.name} -> {self.当前被指控玩家.name}")

        # 当前行动玩家对当前被指控玩家进行指控
        指控牌 = self.当前行动玩家.决策指控(self.当前被指控玩家)

        # 检查指控是否正确
        指控正确 = self.当前被指控玩家.承认(指控牌)

        if 指控正确:
            self.rightCount += 1
            # 如果指控正确，被指控玩家揭露对应位置的牌
            # 公开被揭露的牌
            牌 = self.当前被指控玩家.揭露手牌(指控牌.位置)
            self.公布公开牌消息(self.当前被指控玩家, 牌)
        else:
            # 如果指控错误，当前行动玩家需要揭露自己的一张牌
            目标位置 = self.当前行动玩家.决策揭露手牌()
            牌 = self.当前行动玩家.揭露手牌(目标位置)
            # 公开被揭露的牌
            self.公布公开牌消息(self.当前行动玩家, 牌)
            self.公布否认消息(self.当前被指控玩家, 指控牌)

        # 检查是否只剩一个或更少的存活玩家
        if len([p for p in self.players if p.存活]) <= 1:
            # 游戏结束
            winner = next((i for i in self.players if i.存活), None)
            if winner:
                print(
                    f"游戏结束! 获胜者是{winner.name}。所有玩家的正确率是 {self.rightCount} / {self.turn}")
                print("复盘数据序列", random_instance.历史随机值)
            self.isEnd = True
        else:
            # 设置下一步行动玩家
            # 跳过已淘汰的玩家，找到下一个存活的玩家
            self.nextIndex = (self.currentIndex + 1) % len(self.players)
            while not self.当前被指控玩家.存活:
                self.nextIndex = (self.nextIndex + 1) % len(self.players)

            # 更新当前行动玩家索引
            self.currentIndex = self.nextIndex

            # 计算下一个行动玩家索引
            self.nextIndex = (self.currentIndex + 1) % len(self.players)

            # 确保下一个行动玩家是存活的
            while not self.players[self.nextIndex].存活:
                self.nextIndex = (self.nextIndex + 1) % len(self.players)

    def 公布公开牌消息(self, 玩家: Player, 公开牌: 手牌):
        for player in self.players:
            if player != 玩家:
                player.得知公开牌消息(玩家, 公开牌)

    def 公布否认消息(self, 玩家: Player, 否认牌: 手牌):
        for player in self.players:
            if player != 玩家:
                player.得知否认牌消息(玩家, 否认牌)

    @property
    def 当前行动玩家(self):
        return self.players[self.currentIndex]

    @property
    def 当前被指控玩家(self):
        return self.players[self.nextIndex]

    def __str__(self):
        div = "\n* "
        hidden_cards_str = " ".join(str(card) for card in self.hiddenCards)
        players_str = div.join(
            ("> " if self.currentIndex == i else "  ") + str(p)
            for i, p in enumerate(self.players)
        )
        return f"===当前局面==={div}未分配牌：{hidden_cards_str}{div}{players_str}\n==============\n\n"
