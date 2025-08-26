from .random import random_instance


class Card:
    def __init__(self, isWhite: bool, value: str):
        self.isWhite = isWhite
        self.value = value

    # 静态属性
    白色万能牌 = None
    黑色万能牌 = None
    白色数字牌组 = []
    黑色数字牌组 = []
    全部牌组 = []

    @classmethod
    def _initialize_class(cls):
        """初始化类的静态属性"""
        if not cls.全部牌组:  # 避免重复初始化
            cls.白色万能牌 = cls(True, "-")
            cls.黑色万能牌 = cls(False, "-")
            cls.白色数字牌组 = [cls(True, str(i)) for i in range(12)]
            cls.黑色数字牌组 = [cls(False, str(i)) for i in range(12)]
            cls.全部牌组 = [
                cls.白色万能牌,
                cls.黑色万能牌,
                *cls.白色数字牌组,
                *cls.黑色数字牌组,
            ]

    @staticmethod
    def is白牌(card):
        return card.isWhite

    @staticmethod
    def is黑牌(card):
        return not card.isWhite

    @classmethod
    def sort(cls, cards):
        """FIXME: ai部分"""
        # TODO: -牌插到随机位置，其他牌从小到大,后续可以考虑迷惑算法
        cls._initialize_class()
        万能牌 = [card for card in cards if card.value == "-"]
        按顺序的牌 = [card for card in cards if card.value != "-"]
        # 按数字大小排，数字一样的白色在黑色前面
        按顺序的牌.sort(key=lambda x: (int(x.value), -x.isWhite))

        for card in 万能牌:
            随机位置 = random_instance.nextInt(0, len(按顺序的牌))
            # 把万能卡插到随机位置
            按顺序的牌.insert(随机位置, card)

        return [手牌(card, index) for index, card in enumerate(按顺序的牌)]

    @staticmethod
    def 左比右小(左, 右):
        if 左.value == "-" and 右.value != "-":
            return False  # 有-无法判断
        if int(左.value) < int(右.value):
            return True  # 小的比大的小
        if int(左.value) == int(右.value):
            return 左.isWhite and not 右.isWhite  # 同值的白比黑小
        return False

    @staticmethod
    def 左比右大(左, 右):
        if 左.value == "-" and 右.value != "-":
            return False  # 有-无法判断
        if int(左.value) > int(右.value):
            return True  # 小的比大的小
        if int(左.value) == int(右.value):
            return not 左.isWhite and 右.isWhite
        return False

    def __str__(self):
        # 这俩玩意在终端里看不清。。。
        # content = "⬜" if self.isWhite else "⬛"
        content = "白" if self.isWhite else "黑"
        return f"{content}{self.value}"


class 手牌:
    def __init__(self, card: Card, 位置: int):
        self.位置 = 位置
        self.公开 = False
        self.内容 = card

    def __str__(self):
        content = str(self.内容)
        return f"<{content}>" if self.公开 else f" {content} "


class 概率手牌:
    def __init__(self, 位置: int, dd):
        self.debug = dd
        self.位置 = 位置
        self.概率集合 = set(Card.全部牌组)
        self.公开 = False
        self.已知内容 = None
        self.isWhite = None

    def 排除可能性(self, 牌: Card, reason: str):
        if self.公开:
            return 0  # 保留公开时的可能性

        # debug
        if False:
            if 牌 in self.概率集合:
                print(
                    f"{self.debug['me']} 排除了 {self.debug['name']} 第{self.位置}张牌是{牌} 的可能性，因为 {reason}")

        self.概率集合.discard(牌)
        if len(self.概率集合) == 0:
            print("这张牌的概率变成0了！")

        return len(self.概率集合)

    def 被公开(self, 牌: Card):
        self.公开 = True
        self.已知内容 = 牌
        return 0

    @property
    def 可能性(self):
        if self.公开:
            return 1
        return len(self.概率集合)

    def getSidePropCard(self, max_val: bool):
        """获取当前概率集的边界信息"""
        if self.公开:
            return None  # 没啥好清理的了

        同色万能牌 = Card.白色万能牌 if self.isWhite else Card.黑色万能牌
        if 同色万能牌 in self.概率集合:
            return None

        数字牌 = [a for a in self.概率集合 if a.value != "-"]
        if not 数字牌:
            return None

        数字牌.sort(key=lambda x: int(x.value), reverse=max_val)
        return 数字牌[0] if 数字牌 else None


# 初始化Card类的静态属性
Card._initialize_class()
