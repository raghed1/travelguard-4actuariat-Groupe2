package esprit.msassurance.repository;




import esprit.msassurance.entity.CoverageType;
import esprit.msassurance.entity.Guarantee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GuaranteeRepository extends JpaRepository<Guarantee, Long> {
    List<Guarantee> findByCoverageType(CoverageType coverageType);

    boolean existsByName(String name);

}

