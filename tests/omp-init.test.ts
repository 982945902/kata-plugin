import { expect, test } from "bun:test";
import { realKata, unique } from "./kata-fixture";
import { ompHost } from "./omp-host";
import { describeTodoCall } from "../plugins/oh-my-pi/tsp";

const { scratch, run, show } = realKata({prefix: 'todo-init', author: 'v2-builder', project: 'todo-init', adopt: true});
const tasks = ['Read request', 'Check results'];
for (const input of [{ phases: [{phase:'Build',items:tasks}] }, {list:tasks,phase:'Build'}, {list:[{phase:'Build',items:tasks}]}, {items:tasks,phase:'Build'}]) {
  test(`todo init persists exact tasks and phase: ${JSON.stringify(input)}`, async () => {
    const sid = `todo-${unique()}`;
    const app = ompHost({run:(args,opts)=>run(args,opts.cwd,opts.timeout),cwd:`${scratch}/workspace`,sid,sessionFile:`${scratch}/${sid}.jsonl`});
    await app.event('session_start');
    const result = await app.call({op:'init', ...input});
    expect(result.isError).toBeUndefined();
    expect(result.details.kata.phases.map((p:any)=>p.name)).toEqual(['Build']);
    expect((await show(result.details.kata.parent)).children.map((c:any)=>c.title)).toEqual(tasks);
    expect(describeTodoCall({op:'init',...input}).tool.target).toEndWith('2 items');
    await expect(app.call({op:'init', phases:[{phase:'Bad',items:['Lost']}],items:['Other'],replace:true})).rejects.toThrow('only one');
    expect((await show(result.details.kata.parent)).children.map((c:any)=>c.title)).toEqual(tasks);
    await app.event('session_shutdown');
  });
}
