import getInteractionStates from './getInteractionStates'

describe('helpers > getInteractionStates', function () {
  describe('when the SegmentedLine tool is active and measure mode is off', function () {
    it('activates Draw and Modify and Select; disables Translate, ModifyUncertainty, MoveToClick, Measure', function () {
      expect(getInteractionStates({ activeToolType: 'SegmentedLine', isMeasureModeActive: false })).to.deep.equal({
        measure: false,
        lineStringDraw: true,
        lineStringModify: true,
        pointDraw: false,
        select: true,
        translate: false,
        modifyUncertainty: false,
        moveToClick: false
      })
    })
  })

  describe('when the Polygon tool is active and measure mode is off', function () {
    it('activates the same interactions as the SegmentedLine tool', function () {
      expect(getInteractionStates({ activeToolType: 'Polygon', isMeasureModeActive: false }))
        .to.deep.equal(getInteractionStates({ activeToolType: 'SegmentedLine', isMeasureModeActive: false }))
    })
  })

  describe('when measure mode is on (any active tool)', function () {
    it('activates Measure and disables every feature interaction', function () {
      expect(getInteractionStates({ activeToolType: 'SegmentedLine', isMeasureModeActive: true })).to.deep.equal({
        measure: true,
        lineStringDraw: false,
        lineStringModify: false,
        pointDraw: false,
        select: false,
        translate: false,
        modifyUncertainty: false,
        moveToClick: false
      })
    })

    it('disables every feature interaction even when the tool is not SegmentedLine', function () {
      expect(getInteractionStates({ activeToolType: 'Point', isMeasureModeActive: true, canCreatePoints: true })).to.deep.equal({
        measure: true,
        lineStringDraw: false,
        lineStringModify: false,
        pointDraw: false,
        select: false,
        translate: false,
        modifyUncertainty: false,
        moveToClick: false
      })
    })
  })

  describe('when the Point tool is active with creation enabled and measure mode is off', function () {
    it('activates PointDraw alongside the point-feature interactions', function () {
      expect(getInteractionStates({ activeToolType: 'Point', isMeasureModeActive: false, canCreatePoints: true })).to.deep.equal({
        measure: false,
        lineStringDraw: false,
        lineStringModify: false,
        pointDraw: true,
        select: true,
        translate: true,
        modifyUncertainty: true,
        moveToClick: true
      })
    })
  })

  describe('when the TiePoint tool is active with creation enabled and measure mode is off', function () {
    it('places points the way the Point tool does', function () {
      expect(getInteractionStates({ activeToolType: 'TiePoint', isMeasureModeActive: false, canCreatePoints: true })).to.deep.equal(
        getInteractionStates({ activeToolType: 'Point', isMeasureModeActive: false, canCreatePoints: true })
      )
    })
  })

  describe('when the Point tool is active with creation disabled (move-only) and measure mode is off', function () {
    it('enables Select and the point-feature interactions; disables Draw, Modify, Measure', function () {
      expect(getInteractionStates({ activeToolType: 'Point', isMeasureModeActive: false })).to.deep.equal({
        measure: false,
        lineStringDraw: false,
        lineStringModify: false,
        pointDraw: false,
        select: true,
        translate: true,
        modifyUncertainty: true,
        moveToClick: true
      })
    })

    it('handles an undefined active tool type the same as a non-SegmentedLine tool', function () {
      expect(getInteractionStates({ activeToolType: undefined, isMeasureModeActive: false })).to.deep.equal({
        measure: false,
        lineStringDraw: false,
        lineStringModify: false,
        pointDraw: false,
        select: true,
        translate: true,
        modifyUncertainty: true,
        moveToClick: true
      })
    })

    it('does not activate PointDraw for a non-Point tool even when canCreatePoints is passed', function () {
      expect(getInteractionStates({ activeToolType: 'SegmentedLine', isMeasureModeActive: false, canCreatePoints: true })).to.deep.equal({
        measure: false,
        lineStringDraw: true,
        lineStringModify: true,
        pointDraw: false,
        select: true,
        translate: false,
        modifyUncertainty: false,
        moveToClick: false
      })
    })
  })
})
