package tn.esprit.msindemnisation.repository;

import tn.esprit.msindemnisation.entity.Compensation;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompensationRepository extends JpaRepository<Compensation, Long> {
    List<Compensation> findByClientId(String clientId);
}
