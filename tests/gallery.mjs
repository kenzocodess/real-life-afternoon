import { writeFile } from 'node:fs/promises'
export default async ({ run, shot, wait }) => {
  await shot('menu', 1280, 720)
  await writeFile('tests/colliders.json', JSON.stringify(await run('qa.probe()'), null, 2) + '\n')
  for (const t of [0, 3, 6, 9, 12, 16, 20, 25, 30, 34, 38, 42, 46, 48, 50, 55, 58]) {
    await run('qa.sample(' + t + ')')
    await shot('shot' + t, 1280, 720)
  }
}
