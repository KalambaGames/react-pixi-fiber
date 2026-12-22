import {
  AmbientLight,
  BatchedMesh3D,
  Camera3D,
  Container3D,
  DirectionalLight,
  Mesh3D,
  Model3D,
  ParticleContainer3D,
  PointLight,
  SpotLight,
  Sprite3D,
} from "@pixi/3d";

import type { Behavior } from "react-pixi-fiber";

import { constructorOptions, guardCamera, setActive, viewBehavior, watchVisible } from "./view";

// The options of each class that the instance cannot take after construction: it has no member of that name, or only
// a read-only one. A type test checks each list against the typings of `@pixi/3d`.
export const CONSTRUCTOR_ONLY = {
  AmbientLight: ["renderPipeId"],
  // `renderPipeId` is not an option: the constructor always sets the mesh pipe. A later write makes the view throw.
  BatchedMesh3D: ["instanceData", "renderPipeId", "size"],
  Camera3D: ["renderPipeId"],
  Container3D: ["renderPipeId"],
  DirectionalLight: ["renderPipeId"],
  Mesh3D: ["renderPipeId", "skeleton"],
  Model3D: ["autoPlay", "autoUpdate", "castShadow", "receiveShadow", "renderPipeId", "scene", "source"],
  ParticleContainer3D: [
    "alphaCutoff",
    "alphaMode",
    "billboard",
    "capacity",
    "extraBits",
    "renderPipeId",
    "space",
    "texture",
  ],
  PointLight: ["renderPipeId"],
  SpotLight: ["renderPipeId"],
  Sprite3D: ["renderPipeId"],
  View3D: ["composite", "graph", "pipes"],
} as const;

// The size setters measure against the texture, `pixelSize` or geometry, so the adapter writes them last, as the
// constructor does. ponytail: a change of only the texture or geometry does not measure an unchanged size prop again.
// To keep the size, write the size props again when the texture or geometry changes.
function sizeLast(props: Record<string, unknown>): Record<string, unknown> {
  const ordered = { ...props };
  for (const name of ["width", "height", "depth"]) {
    if (name in ordered) {
      const value = ordered[name];
      delete ordered[name];
      ordered[name] = value;
    }
  }
  return ordered;
}

// `create` passes only the constructor-only props. The core writes every other prop after construction, so the value
// it records as the default of a prop is the class default. A node that leaves or hides moves its view off a camera
// that it is or contains. A node that joins a view or moves in it, with an active camera in it, makes the view choose
// again. A move can come before the other moves of its commit, so the view chooses from the whole tree.
export function nodeBehavior(
  Class: new (options: any) => Container3D,
  tag: keyof typeof CONSTRUCTOR_ONLY
): Behavior<Container3D, Record<string, unknown>> {
  const constructorOnly: readonly string[] = CONSTRUCTOR_ONLY[tag];
  return {
    afterAdd: node => guardCamera(node, false),
    afterMove: node => guardCamera(node, false),
    applyProps(node, oldProps, newProps) {
      this.applyDisplayObjectProps(oldProps && sizeLast(oldProps), sizeLast(newProps));
    },
    beforeRemove: node => guardCamera(node, true),
    constructorOnly,
    create: props => {
      const node = new Class(constructorOptions(props, constructorOnly));
      watchVisible(node);
      return node;
    },
  };
}

export const behaviors: Record<string, Behavior> = {
  AmbientLight: nodeBehavior(AmbientLight, "AmbientLight"),
  BatchedMesh3D: nodeBehavior(BatchedMesh3D, "BatchedMesh3D"),
  Camera3D: {
    ...nodeBehavior(Camera3D, "Camera3D"),
    // `active` is not a member of `Camera3D`.
    applyProps(camera, oldProps, newProps) {
      const { active: _, ...oldRest } = oldProps ?? {};
      const { active, ...rest } = newProps;
      this.applyDisplayObjectProps(oldProps === undefined ? undefined : oldRest, rest);
      setActive(camera as Camera3D, active === true);
    },
  },
  Container3D: nodeBehavior(Container3D, "Container3D"),
  DirectionalLight: nodeBehavior(DirectionalLight, "DirectionalLight"),
  Mesh3D: nodeBehavior(Mesh3D, "Mesh3D"),
  Model3D: nodeBehavior(Model3D, "Model3D"),
  ParticleContainer3D: nodeBehavior(ParticleContainer3D, "ParticleContainer3D"),
  PointLight: nodeBehavior(PointLight, "PointLight"),
  SpotLight: nodeBehavior(SpotLight, "SpotLight"),
  Sprite3D: nodeBehavior(Sprite3D, "Sprite3D"),
  View3D: viewBehavior(CONSTRUCTOR_ONLY.View3D),
};
