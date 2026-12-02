"""Convert OKLCH tokens -> sRGB hex (stdlib only).

Lumora's design tokens are authored in OKLCH (see docs/04-design-system.md).
contrast.py only understands hex, so this script produces the hex mirror used
for the WCAG gate. Re-run after any palette change:

    py replica/design/oklch_to_hex.py > replica/design/tokens.json
"""
import json
import math


def oklch_to_hex(L, C, H):
    h = math.radians(H)
    a = C * math.cos(h)
    b = C * math.sin(h)

    # OKLab -> LMS (non-linear)
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3

    # LMS -> linear sRGB
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s

    def gamma(c):
        c = max(0.0, min(1.0, c))
        return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055

    r, g, bb = gamma(r), gamma(g), gamma(bb)
    return "#%02x%02x%02x" % (
        round(r * 255), round(g * 255), round(bb * 255)
    )


# name -> (L, C, H) straight from docs/04-design-system.md
TOKENS = {
    "bg": (0.16, 0.012, 280),
    "surface": (0.21, 0.014, 280),
    "surface-2": (0.25, 0.016, 280),
    "border": (0.34, 0.016, 280),        # decorative hairline (no AA requirement)
    "border-strong": (0.52, 0.02, 280),  # control/input boundary, must hit 3:1 UI
    "fg": (0.96, 0.005, 280),
    "muted": (0.72, 0.012, 280),
    "gold": (0.80, 0.13, 85),
    "gold-foreground": (0.20, 0.03, 85),
    "violet": (0.62, 0.18, 300),
    # semantic status colours (AA against dark bg)
    "success": (0.72, 0.15, 150),
    "info": (0.70, 0.13, 250),
    "warning": (0.80, 0.15, 80),
    "danger": (0.62, 0.20, 25),
}

# Pairs to gate. [text, bg, size?]  size in {"normal","large","ui"}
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
    ["gold", "bg", "ui"],  # gold as focus ring / UI accent
]


def main():
    colors = {k: oklch_to_hex(*v) for k, v in TOKENS.items()}
    out = {"color": colors, "pairs": PAIRS}
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
