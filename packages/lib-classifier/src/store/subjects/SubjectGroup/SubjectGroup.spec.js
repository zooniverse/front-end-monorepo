import '@store/'
import SubjectGroup from './SubjectGroup'

describe('Model > SubjectGroup', function () {
  let subjectGroup

  before(function () {
    subjectGroup = SubjectGroup.create({
      id: 'testGroup',
      locations: [
        { 'image/png': 'https://foo.bar/example.png' },
        { 'image/png': 'https://foo.bar/example.png' },
        { 'image/png': 'https://foo.bar/example.png' },
        { 'image/png': 'https://foo.bar/example.png' },
      ],
      metadata: {
        '#group_subject_ids': '1111-1112-1113-1114',
        '#subject_group_id': 101,
      }
    })
  })

  it('should exist', function () {
    expect(subjectGroup).to.exist
  })

  it('should contain locations', function () {
    expect(subjectGroup.locations).to.have.lengthOf(4)
  })

  it('should contain subjects IDs', function () {
    expect(subjectGroup.subjectIds).to.have.lengthOf(4)
  })

  describe('with multi-image subjects', function () {
    it('should keep the first location of each subject', function () {
      const multiImageGroup = SubjectGroup.create({
        id: 'testMultiImageGroup',
        locations: [
          { 'image/png': 'https://foo.bar/subject1-image1.png' },
          { 'image/png': 'https://foo.bar/subject1-image2.png' },
          { 'image/png': 'https://foo.bar/subject2-image1.png' },
          { 'image/png': 'https://foo.bar/subject2-image2.png' },
        ],
        metadata: {
          '#group_subject_ids': '1111-1112',
          '#subject_group_id': 102,
        }
      })
      expect(multiImageGroup.locations.map(location => location.url)).to.deep.equal([
        'https://foo.bar/subject1-image1.png',
        'https://foo.bar/subject2-image1.png'
      ])
    })
  })
})
