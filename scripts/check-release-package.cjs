// Run a layout with the unpacked npm package.
const ELK = require(process.argv[2]);
new ELK().layout({ id: 'root', children: [{ id: 'test', width: 10, height: 10 }] })
  .then(graph => {
    if (!Number.isFinite(graph.width)) throw new Error('Packaged layout returned an invalid width');
  })
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
