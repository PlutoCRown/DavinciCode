from .random import random_instance


def shuffle(array):
    """
    洗牌算法
    """
    array_copy = array.copy()
    for i in range(len(array_copy) - 1, 0, -1):
        j = random_instance.nextInt(0, i + 1)
        array_copy[i], array_copy[j] = array_copy[j], array_copy[i]
    return array_copy
