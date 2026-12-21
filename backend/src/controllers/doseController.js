import * as doseService from '../services/adherence/doseService.js';

export const listDoses = async (req, res, next) => {
  try {
    const doses = await doseService.listDoseLogs(req.patientProfile._id, {
      date: req.query.date,
    });
    return res.status(200).json({ success: true, data: { doses } });
  } catch (error) {
    return next(error);
  }
};

export const recordDose = async (req, res, next) => {
  try {
    const dose = await doseService.recordDose(
      req.patientProfile._id,
      req.user._id,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: `Dose marked as ${dose.status}.`,
      data: { dose },
    });
  } catch (error) {
    return next(error);
  }
};

export const checkMissedDoses = async (req, res, next) => {
  try {
    const result = await doseService.checkMissedDoses(req.patientProfile._id, req.body);
    return res.status(200).json({
      success: true,
      message: result.newlyMissed
        ? `${result.newlyMissed} overdue dose(s) recorded as missed.`
        : 'No new overdue doses found.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdherenceReport = async (req, res, next) => {
  try {
    const report = await doseService.getAdherenceReport(
      req.patientProfile._id,
      req.query.range
    );
    return res.status(200).json({ success: true, data: { report } });
  } catch (error) {
    return next(error);
  }
};
