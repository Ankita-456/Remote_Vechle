// daos/assessment.dao.js
const Assessment = require('../../../models/assessment');

exports.create = async (data) => {
  const assessment = new Assessment(data);
  return await assessment.save(); 
};


//  Get assessment by ID

exports.getById = async (id) => {
  console.log("===========",id)
  const assessment = await Assessment.findById(id);
  console.log("Fetched assessment:", assessment);
  return assessment;
};

//  Save (update) assessment
exports.save = async (assessment) => {
  return await assessment.save();
};
