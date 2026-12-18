/*******************************************************************************
 * Copyright (c) 2018 Kiel University and others.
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
const chai = require("chai")
const expect = chai.expect

const { clone, createElk, runtimeName, safeTerminate } = require("../support/runtime");

const graph = {
  id: 'root',
  children: [
    { id: 'n1', x: 20, y: 20, width: 10, height: 10 },
    { id: 'n2', x: 50, y: 50, width: 10, height: 10 }
  ],
  edges: [{ id: 'e1', sources: [ 'n1' ], targets: [ 'n2' ]  }]
}

const graphOverlapping = {
  id: 'root',
  children: [
    { id: 'n1', x: 20, y: 20, width: 10, height: 10 },
    { id: 'n2', x: 25, y: 25, width: 10, height: 10 }
  ],
  edges: [{ id: 'e1', sources: [ 'n1' ], targets: [ 'n2' ]  }]
}

describe(`Layout Algorithms (${runtimeName})`, function() {
  let elk;
  before(async function() {
    elk = await createElk();
  });
  after(function() {
    safeTerminate(elk);
  });

  it('registers DisCo and lays out disconnected nodes', async function() {
    const ids = (await elk.knownLayoutAlgorithms()).map(({ id }) => id)
    expect(ids).to.include('org.eclipse.elk.disco')
    const input = clone(graphOverlapping)
    input.edges = []
    const result = await elk.layout(input, { layoutOptions: { algorithm: 'elk.disco' } })
    const [a, b] = result.children
    expect(Math.abs(a.x - b.x) >= a.width || Math.abs(a.y - b.y) >= a.height).to.equal(true)
  })

  it('SPOrE Compaction', function() {
    return elk.layout(clone(graph), {
      layoutOptions: {
        'algorithm': 'elk.sporeCompaction',
        'elk.spacing.nodeNode': 14,
        'elk.padding': '[left=2, top=2, right=2, bottom=2]'
      }
    }).should.eventually.be.fulfilled
      .then(function (graph) {
        expect(graph.children[0].x).to.equal(2)
        expect(graph.children[0].y).to.equal(2)
        expect(graph.children[1].x).to.equal(26)
        expect(graph.children[1].y).to.equal(26)
      })
  })

  it('SPOrE Overlap Removal', function() {
    return elk.layout(clone(graphOverlapping), {
      layoutOptions: {
        'algorithm': 'elk.sporeOverlap',
        'elk.spacing.nodeNode': 13,
        'elk.padding': '[left=3, top=3, right=3, bottom=3]' }
    }).should.eventually.be.fulfilled
      .then(function (graph) {
        expect(graph.children[0].x).to.equal(3)
        expect(graph.children[0].y).to.equal(3)
        expect(graph.children[1].x).to.equal(26)
        expect(graph.children[1].y).to.equal(26)
      })
  })

  it('Rectangle Packing', function() {
    return elk.layout(clone(graphOverlapping), {
      layoutOptions: {
        'algorithm': 'elk.rectpacking'
      }
    }).should.eventually.be.fulfilled
  })

})