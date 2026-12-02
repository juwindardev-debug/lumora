"""Convert OKLCH tokens -> sRGB hex (stdlib only).

Lumora authors tokens in OKLCH (docs/04-design-system.md). contrast.py only
understands hex, so this produces the hex mirror for the WCAG gate. It writes
BOTH themes:
    tokens.json        (dark, default)
    tokens-light.json  (light)

Run after any palette change:
    py replica/design/oklch_to_hex.py
"""
import json
import math


def oklch_to_hex(L, C, H):
    h = math.radians(H)
    a = C * math.cos(h)
    b = C * math.sin(h)
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s

    def gamma(c):
        c = max(0.0, min(1.0, c))
        return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055

    r, g, bb = gamma(r), gamma(g), gamma(bb)
    return "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(bb * 255))


# name -> (L, C, H) — DARK (default), from docs/04-design-system.md
DARK = {
    "bg": (0.16, 0.012, 280),
    "surface": (0.21, 0.014, 280),
    "surface-2": (0.25, 0.016, 280),
    "border": (0.34, 0.016, 280),
    "border-strong": (0.52, 0.02, 280),
    "fg": (0.96, 0.005, 280),
    "muted": (0.72, 0.012, 280),
    "gold": (0.80, 0.13, 85),
    "gold-foreground": (0.20, 0.03, 85),
    "violet": (0.62, 0.18, 300),
    "success": (0.72, 0.15, 150),
    "info": (0.70, 0.13, 250),
    "warning": (0.80, 0.15, 80),
    "danger": (0.62, 0.20, 25),
}

# LIGHT theme — warm ivory surfaces, deep ink text, deeper amber accent for AA.
LIGHT = {
    "bg": (0.98, 0.004, 85),
    "surface": (0.96, 0.006, 85),
    "surface-2": (0.93, 0.008, 85),
    "border": (0.86, 0.01, 85),
    "border-strong": (0.60, 0.02, 85),
    "fg": (0.22, 0.02, 280),
    "muted": (0.45, 0.015, 280),
    "gold": (0.52, 0.12, 72),
    "gold-foreground": (0.99, 0.005, 85),
    "violet": (0.50, 0.18, 300),
    "success": (0.50, 0.13, 150),
    "info": (0.48, 0.13, 245),
    "warning": (0.52, 0.13, 70),
    "danger": (0.53, 0.19, 25),
}

PAIRS = [
    ["fg", "bg"],
    ["fg", "surface"],
    ["fg", "surface-2"],
    ["muted", "bg"],
    ["muted", "surface"],
    ["gold", "bg"],
    ["gold", "surface"],
    ["gold-foreground", "gold"],
    ["violet", "bg"],
    ["success", "bg"],
    ["info", "bg"],
    ["warning", "bg"],
    ["danger", "bg"],
    ["border-strong", "bg", "ui"],
    ["gold", "bg", "ui"],
]


def build(tokens):
    return {"color": {k: oklch_to_hex(*v) for k, v in tokens.items()}, "pairs": PAIRS}


def main():
    import sys

    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    if which in ("dark", "all"):
        with open("replica/design/tokens.json", "w", encoding="utf-8", newline="\n") as f:
            f.write(json.dumps(build(DARK), indent=2))
    if which in ("light", "all"):
        with open("replica/design/tokens-light.json", "w", encoding="utf-8", newline="\n") as f:
            f.write(json.dumps(build(LIGHT), indent=2))
    print("wrote tokens.json / tokens-light.json")


if __name__ == "__main__":
    main()
