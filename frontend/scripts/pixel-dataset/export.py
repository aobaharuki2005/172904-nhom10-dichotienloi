"""Export the mobile cooking renderer as an offline, versioned asset bundle."""
import argparse
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

SCRIPT = Path(__file__).resolve().parent
FRONTEND = SCRIPT.parents[1]


def read_catalog():
    with tempfile.TemporaryDirectory() as build:
        subprocess.run(
            ["node", "node_modules/typescript/bin/tsc", "--ignoreConfig",
             "--module", "commonjs", "--target", "es2022", "--strict",
             "--types", "node", "--skipLibCheck", "--outDir", build,
             "src/features/cooking/scene.ts"],
            cwd=FRONTEND, check=True,
        )
        output = subprocess.check_output(["node", SCRIPT / "catalog.cjs", build])
        return json.loads(output)


def draw_frame(width, height, runs):
    image = Image.new("RGBA", (width, height))
    draw = ImageDraw.Draw(image)
    for run in runs:
        x, y, w, h = (run[key] for key in ("x", "y", "w", "h"))
        draw.rectangle((x, y, x + w - 1, y + h - 1), fill=run["color"])
    return image


def save_json(root, name, value):
    (root / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def write_previews(root, actions, scale):
    seen = {}
    for action in actions:
        action["tools"] = action.pop("tool").split(", ")
        for clip in action["clips"]:
            frames = clip.pop("frames")
            images = []
            for frame in frames:
                w, h = frame["width"], frame["height"]
                image = draw_frame(w, h, frame["runs"])
                images.append(image.resize((w * scale, h * scale), Image.Resampling.NEAREST))
            if len({image.tobytes() for image in images}) < 2:
                raise ValueError(f"Static clip for {action['id']}")
            stem = f"previews/{action['id']}--{clip['ingredientId'] or 'no-ingredient'}"
            gif_path = root / f"{stem}.gif"
            images[0].save(
                gif_path, save_all=True, append_images=images[1:],
                duration=round(action["loopSec"] * 1000 / len(images)), disposal=2,
            )
            digest = hashlib.sha256(gif_path.read_bytes()).digest()
            if digest in seen:
                raise ValueError(f"Identical previews: {stem} and {seen[digest]}")
            seen[digest] = stem
            with Image.open(gif_path) as gif:
                if gif.n_frames < 2:
                    raise ValueError(f"GIF lost its animation for {action['id']}")
            images[len(images) // 2].save(root / f"{stem}.png")
            clip.update(gif=f"{stem}.gif", png=f"{stem}.png", width=w, height=h)


def write_ingredients(root, ingredients):
    directory = root / "sprites" / "ingredients"
    directory.mkdir(parents=True, exist_ok=True)
    for ingredient in ingredients:
        data = ingredient.pop("sprite")
        sprite = draw_frame(data["width"], data["height"], data["runs"])
        path = directory / f"{ingredient['id']}.png"
        sprite.save(path)
        ingredient["sprite"] = {
            "path": path.relative_to(root).as_posix(),
            "width": sprite.width, "height": sprite.height,
            "anchor": [0, 0],
        }


def write_layers(root, leafy_cut):
    index = {}
    order = list(leafy_cut[0]["frames"][0]["layers"])
    for ingredient in leafy_cut:
        id_ = ingredient["id"]
        index[id_] = []
        for number, frame in enumerate(ingredient["frames"]):
            sources = {}
            for layer, pixels in frame["layers"].items():
                subject = id_ if layer in {"ingredient", "cutPieces"} else "shared"
                path = Path("sprites", "leafy-cut", subject, f"{number:02d}-{layer}.png")
                target = root / path
                target.parent.mkdir(parents=True, exist_ok=True)
                draw_frame(frame["width"], frame["height"], pixels).save(target)
                sources[layer] = path.as_posix()
            index[id_].append({"frame": number, "anchors": frame["anchors"], "sprites": sources})
    return {"width": 96, "height": 60, "layerOrder": order, "ingredients": index}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--scale", type=int, choices=range(1, 9), default=4)
    args = parser.parse_args()
    catalog = read_catalog()
    root = args.output
    (root / "previews").mkdir(parents=True, exist_ok=True)
    actions = catalog["actions"]
    write_previews(root, actions, args.scale)
    save_json(root, "actions.json", actions)
    write_ingredients(root, catalog["ingredients"])
    save_json(root, "ingredients.json", catalog["ingredients"])
    tools = sorted({tool for action in actions for tool in action["tools"]})
    save_json(root, "tools.json", [{"name": tool} for tool in tools])
    save_json(root, "leafy-cut-layers.json", write_layers(root, catalog["leafyCut"]))
    save_json(root, "recipe-examples.json", catalog["recipeExamples"])
    print(f"Exported {len(actions)} actions and {sum(len(action['clips']) for action in actions)} clips to {root}")


if __name__ == "__main__":
    main()
