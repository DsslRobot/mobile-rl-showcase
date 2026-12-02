# LunarBot research project page

Public presentation of the DsslRobot mobile-manipulation project.

**[View the project page](https://dsslrobot.github.io/mobile-rl-showcase/)**

Three newly recorded manipulation tasks show battery insertion, truss assembly and connector locking. Each follows grasping, loaded obstacle passage, installation, release and withdrawal. The full recordings preserve every motion frame at original speed; a separate overview contains explicitly identified excerpts. The three passages use different physical constraints: a low ceiling, staggered uprights and a tall side cabinet. Each source recording uses a fixed camera with spatial FXAA. The connector presentation makes one cut at installation between two recordings whose complete 120 Hz physical states are bitwise identical, exposing both the cabinet passage and the receiving port. Native 1280×720 imagery (1440×810 for the alternate installation view) is upsampled to a 1920×1080 caption canvas. The overview preserves an uninterrupted passage for each task, with cuts only between tasks.

The task system combines a frozen PPO approach policy with coordinated task trajectories, physical wheel and arm drives, and pose-gated kinematic grasp attachment. Independent checks cover every recorded physics frame. Base-relative arm motion at 120 Hz, continuous chassis translation, task timing, source hashes and rendering stability are in `data/tasks.json`; overview cuts are in `data/tasks-overview.json`.

The earlier reaching-only demonstrations remain separately labeled. Their interactive geometry, 45-episode physical intervention study, vector figures and manuscript report the archived research controller. The new manipulation recordings are not counted as additional episodes in that study.

The known-pose lidar study replaces simulator obstacle queries with an independent static reconstruction. The selected controller completes 9/9 original tasks, 28/30 development replays and 28/30 fresh frozen-candidate confirmation tasks (93.3%), with zero sensor collision or invalid-state terminations. Its same-configuration privileged-geometry control completes 9/9. The two fresh failures are timeouts. The earlier failed confirmation and every declared development candidate remain in `data/sensor_results.json`; the protocol is in `data/sensor_success_protocol.json`. These are deterministic local initial offsets in the same three scenes, using ideal first-return scans, supplied poses and explicitly declared geometric recovery. The sensor results do not validate online exploration or replace the scope of the earlier videos.

The research implementation and complete archives are in [DsslRobot/mobile_rl](https://github.com/DsslRobot/mobile_rl), subject to repository access. This repository contains the public presentation artifacts only.

GitHub Actions deploys this buildless site to Pages. For local video seeking, use a server with HTTP Range support, such as `python -m RangeHTTPServer 8766` after installing `RangeHTTPServer`. A basic server without range requests cannot accurately preview video scrubbing.

Source hashes and frame mappings for the earlier reaching presentations are in `media/*-manifest.json`; their numerical results are in `data/results.json`. The paper PDF and editable LaTeX archive are in `paper/`.
