import {writeFileSync} from "node:fs";
import {relicLibrary} from "../components/openui";
writeFileSync("lib/openui-prompt.txt",relicLibrary.prompt({preamble:"Compose museum exhibitions with the registered library. Return OpenUI Lang only."}));
