import * as patientService from '../services/patientService.js';

export const getMe = async (req, res, next) => {
  try {
    const profile = await patientService.getMyProfile(req.user._id);
    return res.status(200).json({ success: true, data: { profile } });
  } catch (error) {
    return next(error);
  }
};

export const putMe = async (req, res, next) => {
  try {
    const profile = await patientService.upsertMyProfile(req.user._id, req.body);
    return res.status(200).json({
      success: true,
      message: 'Patient profile saved',
      data: { profile },
    });
  } catch (error) {
    return next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const profile = await patientService.getProfileById(req.patientProfile);
    return res.status(200).json({ success: true, data: { profile } });
  } catch (error) {
    return next(error);
  }
};

export const updateById = async (req, res, next) => {
  try {
    const profile = await patientService.updateProfileById(
      req.patientProfile,
      req.user._id,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: 'Patient profile updated',
      data: { profile },
    });
  } catch (error) {
    return next(error);
  }
};

export const addCondition = async (req, res, next) => {
  try {
    const profile = await patientService.addCondition(
      req.patientProfile,
      req.user._id,
      req.body
    );
    return res.status(201).json({
      success: true,
      message: 'Medical condition added',
      data: { profile },
    });
  } catch (error) {
    return next(error);
  }
};

export const removeCondition = async (req, res, next) => {
  try {
    const profile = await patientService.removeCondition(
      req.patientProfile,
      req.user._id,
      req.params.conditionId
    );
    return res.status(200).json({
      success: true,
      message: 'Medical condition removed',
      data: { profile },
    });
  } catch (error) {
    return next(error);
  }
};

export const addAllergy = async (req, res, next) => {
  try {
    const profile = await patientService.addAllergy(
      req.patientProfile,
      req.user._id,
      req.body
    );
    return res.status(201).json({
      success: true,
      message: 'Allergy recorded',
      data: { profile },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAllergy = async (req, res, next) => {
  try {
    const profile = await patientService.updateAllergy(
      req.patientProfile,
      req.user._id,
      req.params.allergyId,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: 'Allergy updated',
      data: { profile },
    });
  } catch (error) {
    return next(error);
  }
};

export const removeAllergy = async (req, res, next) => {
  try {
    const profile = await patientService.removeAllergy(
      req.patientProfile,
      req.user._id,
      req.params.allergyId
    );
    return res.status(200).json({
      success: true,
      message: 'Allergy removed',
      data: { profile },
    });
  } catch (error) {
    return next(error);
  }
};
