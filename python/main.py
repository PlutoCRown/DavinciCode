from .game import 达芬奇密码
from .player import Player
import asyncio
import time


def main():
    # 创建游戏实例
    游戏 = 达芬奇密码([
        Player("我自己"),
        Player("魔理沙"),
        Player("八云紫"),
        Player("琪露诺"),
    ])

    # 发牌
    游戏.发牌()
    print(游戏)

    # 游戏主循环
    async def run():
        while not 游戏.isEnd:
            游戏.下一步()
            print(游戏)
            if not 游戏.isEnd:
                await asyncio.sleep(0.1)  # 100ms延迟

    # 运行游戏
    asyncio.run(run())


if __name__ == "__main__":
    main()
