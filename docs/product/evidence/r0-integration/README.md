# R0 local synthetic release integration

The release baseline is identified by the annotated tag `r0-local-synthetic` after exact-candidate validation and publication to main. The [release readiness assessment](../../R0-FINAL-READINESS.md) defines the accepted scope.

| Input | Pinned head or baseline |
| --- | --- |
| Main policy and legacy baseline | `5b4180f784b76d421202f4f5502344625a482aa1` |
| Final functional prerequisite from PR #16 | `50f3a5be4a22cb0fbbaa7887e366e7c4c8db8117` |
| SE-1/N1 from PR #25 | `8f69e34cd265d197485dc4afc6a447227777f31` |
| RC-1 overlap evidence from PR #27 | `a33329e437a2fe5734b1da4afc6a447227777f31` |
| RM-1 evidence from PR #28 | `cc144b52347c1e2a5687e12d43c099e5296197d0` |
| Parity audit from PR #29 | `67ad7b2108e0905f136a39bcd6ec1689457094c4` |
| G1/G2 and N1 evidence from PR #30 | `04343ab13afc5007b3b7cc3df898b9ac629f55d6` |
| Readiness record from PR #31 | `e43ff5166a4e58ea7d6eb8c7f6561a33652e21b2` |
| Browser harness and evidence from PR #32 and initial PR #33 | `2d6d087c02ee28a0283decad8ec08e13d5f4e7f3` |

Integration retains these commits and prerequisites as ancestors through merge commits. PR #25's conflict affects one historical register. The resolution preserves the earlier common text, both appended evidence sections, and the later RC-1 appendix. Main's approved product documentation and legacy tree are retained. Product, test and migration files in `backend/` and `vnext/` outside the evidence directory match the tested harness head byte for byte.

[Native Windows acceptance record](WINDOWS-ACCEPTANCE.md) · [Owner authorization](https://github.com/vanasperena-ux/nukmiris/issues/7#issuecomment-7891003631)
