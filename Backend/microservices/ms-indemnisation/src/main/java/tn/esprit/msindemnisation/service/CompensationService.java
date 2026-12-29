package tn.esprit.msindemnisation.service;

import tn.esprit.msindemnisation.dto.Approval;
import tn.esprit.msindemnisation.entity.Compensation;
import java.util.List;

public interface CompensationService {
    List<Compensation> findByClient(String clientId);
    List<Compensation> findAll();
    Compensation get(Long id);
    void registerApproval(Approval event);
    Compensation calculate(Long id);
    Compensation pay(Long id, String reference);
}
