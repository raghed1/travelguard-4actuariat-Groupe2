package tn.esprit.msindemnisation;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface Compensations extends JpaRepository<Compensation, Long> {
    List<Compensation> findByClientId(String clientId);
}
