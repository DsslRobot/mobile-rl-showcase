# LunarBot research project page

Public presentation of the DsslRobot mobile-manipulation project.

**[View the project page](https://dsslrobot.github.io/mobile-rl-showcase/)**

Three complete 1080p videos preserve the original recorded physics frames and timing. Added diagrams use synchronized measured link poses. These are redesigned presentations of archived static-workcell rollouts, not new simulation trials. The page includes interactive geometry, dimensioned trajectory metrics, vector figures and an anonymous manuscript draft.

The research implementation and complete archives are in [DsslRobot/mobile_rl](https://github.com/DsslRobot/mobile_rl), subject to repository access. This repository contains the public presentation artifacts only.

GitHub Actions deploys this buildless site to Pages. For local video seeking, use a server with HTTP Range support, such as `python -m RangeHTTPServer 8766` after installing `RangeHTTPServer`. A basic server without range requests cannot accurately preview video scrubbing.

Source hashes and frame mappings are in `media/*-manifest.json`; numerical results are in `data/results.json`. The paper PDF and editable LaTeX archive are in `paper/`.
