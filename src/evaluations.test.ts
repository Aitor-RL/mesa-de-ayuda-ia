import { expect, it } from 'vitest'
import { before, after, comparisons, highlights } from './evaluations'
import cases from '../scripts/cases.json'

it('compara las mismas consultas y objetivos en los dos registros publicados', () => {
  expect(before).toHaveLength(cases.length)
  expect(after.map(row => row.test)).toEqual(cases)
  expect(comparisons.map(pair => pair.original.test)).toEqual(cases)
  for (const log of [before, after]) {
    for (const run of log) {
      expect(run.elapsedMs).toBeGreaterThanOrEqual(0)
      const { result, test } = run
      const matches = result.kind === test.kind && (
        result.kind === 'answer' ? result.citations.some(source => source.id === test.section)
          : result.kind === 'ticket' ? result.draft.category === test.category : true
      )
      expect(run.pass).toBe(matches)
    }
  }
})

it('vincula los cuatro ejemplos a los resultados que explican', () => {
  const examples = highlights.map(item => comparisons[item.index])
  expect(examples.map(({ original, current }) => [original.pass, current.pass])).toEqual([
    [false, true], [true, true], [false, true], [false, false],
  ])
  expect(examples[0].current.result.kind).toBe('ticket')
  expect(examples[1].current.result).toMatchObject({ text: expect.stringContaining('olvida la red') })
  expect(examples[2].current.result.kind).toBe('clarify')
})
