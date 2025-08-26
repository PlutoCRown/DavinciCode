import random as py_random


class Random:
    def __init__(self):
        self.历史随机值 = []  # 这个值跑到最后会把某张牌概率搞到0
        self.当前索引 = 0
        self.mockMode = False

    def nextInt(self, min_val: int, max_val: int) -> int:
        if min_val >= max_val:
            raise ValueError("min必须小于max")

        if self.mockMode:
            # mock模式：按顺序重放历史值
            if self.当前索引 >= len(self.历史随机值):
                raise ValueError("历史随机值已用完，无法继续mock模式")
            随机值 = self.历史随机值[self.当前索引]
            self.当前索引 += 1
        else:
            # 正常模式：生成新的随机值并存储
            随机值 = py_random.random()
            self.历史随机值.append(随机值)

        # 将0-1的随机值映射到min-max范围
        范围 = max_val - min_val
        映射值 = int(随机值 * 范围) + min_val

        return 映射值


# 创建全局实例
random_instance = Random()
