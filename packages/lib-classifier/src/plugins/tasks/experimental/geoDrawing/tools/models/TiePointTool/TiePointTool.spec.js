import TiePointTool, { DEFAULT_MAX_PAIRS } from './TiePointTool'

describe('Model > TiePointTool', function () {
  it('should have a type of "TiePoint"', function () {
    const tool = TiePointTool.create({ type: 'TiePoint' })
    expect(tool.type).to.equal('TiePoint')
  })

  it('should default color and label to empty strings', function () {
    const tool = TiePointTool.create({ type: 'TiePoint' })
    expect(tool.color).to.equal('')
    expect(tool.label).to.equal('')
  })

  it('should allow 4 pairs by default, with none required', function () {
    const tool = TiePointTool.create({ type: 'TiePoint' })
    expect(DEFAULT_MAX_PAIRS).to.equal(4)
    expect(tool.max).to.equal(4)
    expect(tool.min).to.equal(0)
    expect(tool.canCreate).to.equal(true)
  })

  it('should accept a configured min and max', function () {
    const tool = TiePointTool.create({ type: 'TiePoint', min: 3, max: 12 })
    expect(tool.min).to.equal(3)
    expect(tool.max).to.equal(12)
  })

  it('should coerce string bounds from Panoptes JSON to numbers', function () {
    const tool = TiePointTool.create({ type: 'TiePoint', min: '2', max: '6' })
    expect(tool.min).to.equal(2)
    expect(tool.max).to.equal(6)
  })

  it('should fall back to the default max when max is empty', function () {
    const tool = TiePointTool.create({ type: 'TiePoint', max: '' })
    expect(tool.max).to.equal(4)
  })

  it('should offer no photo preview unless the workflow asks for one', function () {
    expect(TiePointTool.create({ type: 'TiePoint' }).preview).to.equal(false)
    expect(TiePointTool.create({ type: 'TiePoint', preview: true }).preview).to.equal(true)
  })

  it('should place the photo with a similarity fit unless the workflow asks for an affine one', function () {
    expect(TiePointTool.create({ type: 'TiePoint' }).transform_method).to.equal('similarity')
    expect(TiePointTool.create({ type: 'TiePoint', transform_method: 'affine' }).transform_method).to.equal('affine')
  })

  it('should not allow creation when max is 0', function () {
    const tool = TiePointTool.create({ type: 'TiePoint', max: 0 })
    expect(tool.canCreate).to.equal(false)
  })
})
