import * as medicationService from '../services/medication/medicationService.js';

export const listMedications = async (req, res, next) => {
  try {
    const medications = await medicationService.listPatientMedications(req.patientProfile._id);
    return res.status(200).json({ success: true, data: { medications } });
  } catch (error) {
    return next(error);
  }
};

export const addMedication = async (req, res, next) => {
  try {
    const medication = await medicationService.addPatientMedication(
      req.patientProfile._id,
      req.user._id,
      req.body
    );
    return res.status(201).json({
      success: true,
      message: 'Medicine added.',
      data: { medication },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateMedication = async (req, res, next) => {
  try {
    const medication = await medicationService.updatePatientMedication(
      req.patientProfile._id,
      req.user._id,
      req.params.id,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: 'Medicine updated.',
      data: { medication },
    });
  } catch (error) {
    return next(error);
  }
};

export const togglePauseMedication = async (req, res, next) => {
  try {
    const medication = await medicationService.togglePausePatientMedication(
      req.patientProfile._id,
      req.user._id,
      req.params.id
    );
    return res.status(200).json({
      success: true,
      message: 'Medicine status updated.',
      data: { medication },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteMedication = async (req, res, next) => {
  try {
    const result = await medicationService.deletePatientMedication(
      req.patientProfile._id,
      req.user._id,
      req.params.id
    );
    return res.status(200).json({
      success: true,
      message: 'Medicine deleted.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
