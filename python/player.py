from .card import Card, 手牌, 概率手牌
from .game import 分配卡数量
from .random import random_instance

global_index = 0


class Player:
    def __init__(self, name: str):
        global global_index
        self.id = global_index
        global_index += 1
        self.name = name
        self.其他对家 = {}
        self.我的手牌 = []

    @property
    def 存活(self):
        return any(not c.公开 for c in self.我的手牌)

    def 看牌背(self):
        return [{"isWhite": c.内容.isWhite, "index": c.位置} for c in self.我的手牌]

    def 发牌(self, 牌: list):
        self.我的手牌 = Card.sort(牌)

    def 开局(self, players: list):
        for player in players:
            if player.id == self.id:
                continue
            对家 = Partner(player, 分配卡数量 // len(players), self.name)
            self.其他对家[player.id] = 对家
            对家.排除策略_看牌背颜色(player.看牌背())
            对家.排除策略_自己持有牌(self.我的手牌)
            对家.排除策略_位置本身()

    def 决策指控(self, 下家):
        猜测对象 = self.其他对家[下家.id]
        # TODO: 现在先对下家刷数据即可，后续可以应该每回合对每家刷，因为把某个数据刷少了也能同步猜出其他家的牌
        猜测对象.排除策略_框定大小范围()
        牌 = 猜测对象.最有可能的牌
        print(f"{self.name} 认为 {下家.name} 的牌可能如下: ")
        for c in 猜测对象.在我想象中的牌:
            a = list(c.概率集合)
            if c.公开:
                print(f"\t第{c.位置}张 {'白' if c.isWhite else '黑'}牌 已经公开为 {c.已知内容}")
            else:
                print(
                    f"\t第{c.位置}张 {'白' if c.isWhite else '黑'}牌 可能是: {', '.join(i.__str__()[1:] for i in a)}")

        # FIXME: ai部分
        # 这里还要进行决策选哪张，不能随机选
        result = 手牌(
            list(牌.概率集合)[random_instance.nextInt(0, len(牌.概率集合))],
            牌.位置
        )
        if len(牌.概率集合) <= 1:
            print(f"✨ {self.name} 信心十足！")
        else:
            print(f"{self.name} 有 1/{len(牌.概率集合)} 的把握")
        print(f"于是 {self.name} 指控 {下家.name} 的第 {result.位置} 张牌是 {result.内容}。")
        return result

    def 承认(self, 牌: 手牌):
        right = self.我的手牌[牌.位置].内容 == 牌.内容
        print("✅ 猜对了！" if right else "❌ 然而这并不对...")
        return right

    def 揭露手牌(self, 位置: int):
        print(f"{self.name} 翻开了第 {位置} 张手牌，牌面是 {self.我的手牌[位置].内容} 。\n")
        self.我的手牌[位置].公开 = True
        return self.我的手牌[位置]

    def 决策揭露手牌(self):
        # FIXME: ai部分
        # 你应该公开一张自己的牌，但是尽可能的不要缩小你的范围 导致别人更容易猜中
        # 以公开消息推断其他人对自己是否有已知牌，优先公开容易被猜到的牌
        for i, c in enumerate(self.我的手牌):
            if not c.公开:
                return i
        return -1

    def 得知公开牌消息(self, 玩家, 公开牌: 手牌):
        公开人 = self.其他对家[玩家.id]
        for 概率手牌 in 公开人.在我想象中的牌:
            if 概率手牌.位置 == 公开牌.位置:
                概率手牌.被公开(公开牌.内容)
                break
        公开人.排除策略_顺序性(公开牌)
        # 所有人都不可能持有这张牌了
        for 每个人 in self.其他对家.values():
            每个人.排除策略_此牌已被其他人公开(公开牌)

    def 得知否认牌消息(self, 玩家, 否认牌: 手牌):
        self.其他对家[玩家.id].排除策略_否认了此牌(否认牌)

    def __str__(self):
        status = "(存活)" if self.存活 else "(死亡)"
        cards_str = " ".join(c.__str__().ljust(5) for c in self.我的手牌)
        return f"{self.name}{status}\t{cards_str}"


# 对家，猜测玩家
class Partner:
    def __init__(self, player: Player, 手牌数量: int, me):
        self.本体 = player
        self.主视角 = me
        self.在我想象中的牌 = [
            概率手牌(index, {"name": self.本体.name, "me": me}) for index in range(手牌数量)]

    # region: 初始化策略
    def 排除策略_看牌背颜色(self, 牌背: list):
        for 每张牌 in self.在我想象中的牌:
            for 背 in 牌背:
                if 背["index"] == 每张牌.位置:
                    每张牌.isWhite = 背["isWhite"]
                    # 过滤这种颜色的牌
                    for c in Card.全部牌组:
                        if c.isWhite != 背["isWhite"]:
                            每张牌.排除可能性(c, "看牌背颜色就知道了")
                    break

    def 排除策略_位置本身(self):
        # 在同色的牌里面
        # 0: 任何可能 不可能是8,9,10,11
        # 1: 任何可能 不可能是9,10,11
        # 2: 不可能是0 不可能是10,11
        # 3: 不可能是0,1 不可能是11
        # 4: 不可能是0,1,2 任何可能
        # 5: 不可能是0,1,2,3 任何可能

        白色牌 = [card for card in self.在我想象中的牌 if card.isWhite]
        所有的白色牌 = sorted(Card.白色数字牌组, key=lambda x: int(x.value))
        黑色牌 = [card for card in self.在我想象中的牌 if not card.isWhite]
        所有的黑色牌 = sorted(Card.黑色数字牌组, key=lambda x: int(x.value))

        # 正向排除
        for i in range(2, len(白色牌)):
            for 这个可能 in 所有的白色牌[:i-1]:
                白色牌[i].排除可能性(这个可能, "排除策略_位置本身")

        for i in range(2, len(黑色牌)):
            for 这个可能 in 所有的黑色牌[:i-1]:
                黑色牌[i].排除可能性(这个可能, "排除策略_位置本身")

        # 负向排除
        iter_val = 0
        for i in range(len(白色牌) - 3, -1, -1):
            iter_val += 1
            for 这个可能 in 所有的白色牌[-iter_val:]:
                白色牌[i].排除可能性(这个可能, "排除策略_位置本身")

        iter_val = 0
        for i in range(len(黑色牌) - 3, -1, -1):
            iter_val += 1
            for 这个可能 in 所有的黑色牌[-iter_val:]:
                黑色牌[i].排除可能性(这个可能, "排除策略_位置本身")

    def 排除策略_自己持有牌(self, 我的牌: list):
        for 牌 in 我的牌:
            for 每张牌 in self.在我想象中的牌:
                每张牌.排除可能性(牌.内容, "这张牌在我手里")

    # region: 监听变化策略
    def 排除策略_此牌已被其他人公开(self, 公开牌: 手牌):
        for 每张牌 in self.在我想象中的牌:
            每张牌.排除可能性(公开牌.内容, "有人公开了" + 公开牌.内容.__str__())

    def 排除策略_顺序性(self, 已知移除牌: 手牌):
        # 例如手牌存在以下可能性，那么将会移除
        # 1 2 3 4 * * * * * ...
        # 1 2 3 4 * * * * * ...
        #        (5)        ...
        # * * * * * 6 7 8 9 ...
        # * * * * * 6 7 8 9 ...
        # * * * * * 6 7 8 9 ...
        if 已知移除牌.内容.value == "-":
            return

        for 每张牌, 位置 in enumerate(self.在我想象中的牌):
            if 每张牌.公开:
                continue  # 公开的牌就没必要再算了

            toRemove = []
            if 每张牌.位置 < 已知移除牌.位置:
                # 对于每张左边的牌
                for 牌 in 每张牌.概率集合:
                    # 比公开牌还大  的猜测移除
                    if Card.左比右大(牌, 已知移除牌.内容):
                        toRemove.append(牌)
            elif 每张牌.位置 > 已知移除牌.位置:
                # 对于每张右边的牌
                for 牌 in 每张牌.概率集合:
                    # 比公开牌还小 的猜测移除
                    if Card.左比右小(牌, 已知移除牌.内容):
                        toRemove.append(牌)

            for 牌 in toRemove:
                每张牌.排除可能性(
                    牌,
                    f"a顺序性, 他第{已知移除牌.位置}张牌都是{已知移除牌.内容}，那第{位置}张牌不可能是{牌}"
                )

    def 排除策略_否认了此牌(self, 否认牌: 手牌):
        for 概率手牌 in self.在我想象中的牌:
            if 概率手牌.位置 == 否认牌.位置:
                概率手牌.排除可能性(否认牌.内容, "他刚才否则这个指控")
                break

    # region: 执行前约束策略
    def 排除策略_框定大小范围(self):
        """
        | 例如 刚排除了最后一张牌是11，那么他前面的所有牌都失去了11的可能性
        | 第 n 张牌排除可能性后，如范围发生缩小（例如原本可能性是347， 排除了3或者7），那么需要广播该位置
        | 例如手牌存在以下可能性
        | 1 2 3 4 5 6       ...
        | 1 2 3 4 5 6       ...
        |     * 4     7     ...
        |       * 5 6 7 8 9 ...
        |       * 5 6 7 8 9 ...
        |       * 5 6 7 8 9 ...
        |       * 5 6 7 8 9 ...
        | 移除第n牌3可能性的时候，也要移除n+牌的4可能性
        | 1 2 3 * * *       ...  
        | 1 2 3 * * *       ...
        |     3 4     *     ...
        |       4 5 6 7 8 9 ...
        |       4 5 6 7 8 9 ...
        |       4 5 6 7 8 9 ...
        |       4 5 6 7 8 9 ...
        | 移除第n牌7可能性的时候，也要移除n-牌的4 5 6可能性
        """
        for 这张牌, 位置 in enumerate(self.在我想象中的牌):
            最小的可能 = 这张牌.getSidePropCard(False)
            最大的可能 = 这张牌.getSidePropCard(True)

            for 其他牌, 其他牌位置 in enumerate(self.在我想象中的牌):
                if 其他牌位置 < 位置 and 最大的可能:
                    a = [i for i in Card.全部牌组 if Card.左比右大(i, 最大的可能)]
                    for i in a:
                        其他牌.排除可能性(
                            i,
                            f"后面第{位置}个最大都是{最大的可能}了，这张肯定不可能小到这种值 {a}"
                        )
                elif 其他牌位置 > 位置 and 最小的可能:
                    a = [i for i in Card.全部牌组 if Card.左比右小(i, 最小的可能)]
                    for i in a:
                        其他牌.排除可能性(
                            i,
                            f"前面第{位置}个最小都是{最小的可能}了，这张肯定不可能大到这种值 {a}"
                        )

    # region: 未实现啊啊啊啊啊啊
    def 排除策略_未公开但已猜到(self):
        # 假如当前对家的当前牌有可能是 黑3、黑8，但是另一家也有这个可能，
        # 但是另一家的有个未公开的黑牌在公开的4前面，实际上对另一家已猜到一定是3了，这时候可以对当前玩家排除3的可能
        pass

    def 排除策略_不可信的_当前玩家发生指控(self):
        # 假如当前玩家指控了某家，那他自己肯定没有这张牌（除非他忽悠你）
        pass

    @property
    def 最有可能的牌(self):
        sorted_cards = sorted(
            [i for i in self.在我想象中的牌 if not i.公开],
            key=lambda x: x.可能性
        )
        return sorted_cards[0] if sorted_cards else None
