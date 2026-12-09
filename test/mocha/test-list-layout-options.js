/*******************************************************************************
 * Copyright (c) 2026 Kiel University and others.
 * 
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 * 
 * This Source Code may also be made available under the following Secondary
 * Licenses when the conditions for such availability set forth in the Eclipse
 * Public License v. 2.0 are satisfied: GPL-3.0 which is available at
 * https://www.gnu.org/licenses/gpl-3.0-standalone.html.
 *
 * SPDX-License-Identifier: EPL-2.0 OR GPL-3.0-or-later
 *******************************************************************************/
const assert = require('node:assert/strict')
const ELK = require('../../lib/main.js')

const cuts = 'elk.layered.wrapping.cutting.cuts'

function path() {
  const children = Array.from({ length: 6 }, (_, index) => ({
    id: 'n' + index,
    width: 30,
    height: 30
  }))
  return {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.layered.wrapping.strategy': 'SINGLE_EDGE',
      'elk.layered.wrapping.cutting.strategy': 'MANUAL'
    },
    children,
    edges: children.slice(1).map((child, index) => ({
      id: 'e' + index,
      sources: [children[index].id],
      targets: [child.id]
    }))
  }
}

function wrapsBeforeFourthNode(graph) {
  const third = graph.children[2]
  const fourth = graph.children[3]
  return fourth.x < third.x && fourth.y > third.y
}

describe('integer list layout options', function () {
  const elk = new ELK()

  it('uses a native array to set a manual wrapping cut', async function () {
    const graph = path()
    graph.layoutOptions[cuts] = [3]
    assert.ok(wrapsBeforeFourthNode(await elk.layout(graph)))
  })

  it('lets an explicit empty array override global cuts', async function () {
    const options = { layoutOptions: { [cuts]: [3] } }
    assert.ok(wrapsBeforeFourthNode(await elk.layout(path(), options)))

    const graph = path()
    graph.layoutOptions[cuts] = []
    assert.ok(!wrapsBeforeFourthNode(await elk.layout(graph, options)))
  })

  it('ignores a list with an invalid element as a whole', async function () {
    for (const invalid of ['4', null, 2.5, 2147483648]) {
      const graph = path()
      graph.layoutOptions[cuts] = [3, invalid]
      assert.ok(!wrapsBeforeFourthNode(await elk.layout(graph)))
    }
  })
})
