const assert = require('assert')
const jf = require('../')

/* global describe it beforeEach */

describe('> custom filesystem method context', () => {
  let fs
  const file = 'data.json'
  const obj = { name: 'JP' }

  beforeEach(() => {
    fs = {
      files: { [file]: JSON.stringify(obj) },
      readFile (path, options, callback) {
        const data = this.files[path]
        process.nextTick(() => callback(null, data))
      },
      writeFile (path, data, options, callback) {
        this.files[path] = data
        process.nextTick(() => callback(null))
      }
    }
  })

  it('preserves the receiver when reading with a promise', async () => {
    assert.deepStrictEqual(await jf.readFile(file, { fs }), obj)
  })

  it('preserves the receiver when reading with a callback', (done) => {
    jf.readFile(file, { fs }, (err, data) => {
      try {
        assert.ifError(err)
        assert.deepStrictEqual(data, obj)
        done()
      } catch (error) {
        done(error)
      }
    })
  })

  it('preserves the receiver when writing with a promise', async () => {
    await jf.writeFile(file, obj, { fs, spaces: 2, finalEOL: false })
    assert.strictEqual(fs.files[file], JSON.stringify(obj, null, 2))
  })

  it('preserves the receiver when writing with a callback', (done) => {
    jf.writeFile(file, obj, { fs }, (err) => {
      try {
        assert.ifError(err)
        assert.strictEqual(fs.files[file], JSON.stringify(obj) + '\n')
        done()
      } catch (error) {
        done(error)
      }
    })
  })

  it('propagates read errors from the custom filesystem', async () => {
    const error = new Error('read failed')
    fs.error = error
    fs.readFile = function (path, options, callback) {
      const err = this.error
      process.nextTick(() => callback(err))
    }
    await assert.rejects(jf.readFile(file, { fs }), err => err === error)
  })

  it('propagates write errors from the custom filesystem', (done) => {
    const error = new Error('write failed')
    fs.error = error
    fs.writeFile = function (path, data, options, callback) {
      const err = this.error
      process.nextTick(() => callback(err))
    }
    jf.writeFile(file, obj, { fs }, (err) => {
      try {
        assert.strictEqual(err, error)
        done()
      } catch (assertionError) {
        done(assertionError)
      }
    })
  })
})
