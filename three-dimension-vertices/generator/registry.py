"""Model registry. Category modules decorate builder functions with @model."""
from sdfgen import Model

REGISTRY = []  # list of (index, name, description, static, builder)


def model(index, name, description, static=False):
    def deco(fn):
        REGISTRY.append((index, name, description, static, fn))
        return fn
    return deco


def build(entry):
    index, name, desc, static, fn = entry
    m = Model(name, desc, static)
    fn(m)
    return m
