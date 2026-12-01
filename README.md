# LunarBot research project page

Public presentation of the DsslRobot mobile-manipulation project.

**[View the project page](https://dsslrobot.github.io/mobile-rl-showcase/)**

Three newly recorded manipulation tasks show battery insertion, truss assembly and connector locking. Each follows grasping, loaded obstacle passage, installation, release and withdrawal. The full recordings preserve every motion frame at original speed; a separate overview contains explicitly identified excerpts. Gripper close-ups render the same physical state as the main view. Native 1280×720 images are upsampled for a 1920×1080 presentation with crisp captions.

The task system combines a frozen PPO approach policy with coordinated task trajectories, physical wheel and arm drives, and pose-gated kinematic grasp attachment. Independent checks cover every recorded physics frame. Task timing, motion metrics, source hashes and rendering details are in `data/tasks.json`; overview cuts are in `data/tasks-overview.json`.

The earlier reaching-only demonstrations remain separately labeled. Their interactive geometry, 45-episode physical intervention study, vector figures and manuscript report the archived research controller. The new manipulation recordings are not counted as additional episodes in that study.

The research implementation and complete archives are in [DsslRobot/mobile_rl](https://github.com/DsslRobot/mobile_rl), subject to repository access. This repository contains the public presentation artifacts only.

GitHub Actions deploys this buildless site to Pages. For local video seeking, use a server with HTTP Range support, such as `python -m RangeHTTPServer 8766` after installing `RangeHTTPServer`. A basic server without range requests cannot accurately preview video scrubbing.

Source hashes and frame mappings for the earlier reaching presentations are in `media/*-manifest.json`; their numerical results are in `data/results.json`. The paper PDF and editable LaTeX archive are in `paper/`.
